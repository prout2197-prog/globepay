import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { generateCard, makeActivationCode } from "@/lib/card-generator";

export type CardProduct = Database["public"]["Tables"]["card_products"]["Row"];
export type UserCard = Database["public"]["Tables"]["user_cards"]["Row"];

function publicClient() {
  const url = process.env.SUPABASE_URL!;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

/** Public catalogue — used by marketing pages and the dashboard alike. */
export const listCardProducts = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("card_products")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const listMyCards = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("user_cards")
      .select("*, product:card_products(*)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const issueCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ product_code: z.string().min(2).max(40) }).parse(raw))
  .handler(async ({ data, context }) => {
    const { data: product, error: productError } = await context.supabase
      .from("card_products")
      .select("*")
      .eq("code", data.product_code)
      .eq("is_active", true)
      .maybeSingle();
    if (productError) throw new Error(productError.message);
    if (!product) throw new Error("That card tier is no longer available.");

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("full_name, kyc_status")
      .eq("id", context.userId)
      .maybeSingle();

    const holder = (profile?.full_name ?? "").trim();
    if (holder.length < 2) {
      throw new Error("Complete your profile name before requesting a card.");
    }

    const { count } = await context.supabase
      .from("user_cards")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .in("status", ["pending", "active"]);
    if ((count ?? 0) >= 3) {
      throw new Error("You already hold the maximum of 3 active cards.");
    }

    const generated = generateCard(product.scheme, holder);

    const { data: existingPrimary } = await context.supabase
      .from("user_cards")
      .select("id")
      .eq("user_id", context.userId)
      .eq("is_primary", true)
      .maybeSingle();

    const { data: inserted, error } = await context.supabase
      .from("user_cards")
      .insert({
        user_id: context.userId,
        product_id: product.id,
        holder_name: generated.holder,
        last4: generated.last4,
        scheme: product.scheme,
        expiry_month: generated.expiryMonth,
        expiry_year: generated.expiryYear,
        status: "pending",
        is_primary: !existingPrimary,
        activation_code: makeActivationCode(),
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    // Full PAN and CVV live in a private vault table that no signed-in role can read.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: secretError } = await supabaseAdmin
      .from("card_secrets")
      .insert({ card_id: inserted.id, card_number: generated.number, cvv: generated.cvv });
    if (secretError) {
      await supabaseAdmin.from("user_cards").delete().eq("id", inserted.id);
      throw new Error(secretError.message);
    }

    return inserted;
  });

export const activateCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        card_id: z.string().uuid(),
        code: z.string().trim().min(6).max(12),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { data: card, error } = await context.supabase
      .from("user_cards")
      .select("*")
      .eq("id", data.card_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!card) throw new Error("Card not found.");
    if (card.status === "active") throw new Error("This card is already active.");
    if (card.status === "cancelled") throw new Error("This card has been cancelled.");

    if ((card.activation_code ?? "").toUpperCase() !== data.code.toUpperCase()) {
      throw new Error("The activation code does not match the one issued for this card.");
    }

    const { error: updateError } = await context.supabase
      .from("user_cards")
      .update({ status: "active", activated_at: new Date().toISOString(), activation_code: null })
      .eq("id", card.id);
    if (updateError) throw new Error(updateError.message);

    const { error: profileError } = await context.supabase
      .from("profiles")
      .update({ card_activated: true })
      .eq("id", context.userId);
    if (profileError) throw new Error(profileError.message);

    return { ok: true };
  });

export const setPrimaryCard = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ card_id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { error: clearError } = await context.supabase
      .from("user_cards")
      .update({ is_primary: false })
      .eq("user_id", context.userId)
      .eq("is_primary", true);
    if (clearError) throw new Error(clearError.message);

    const { error } = await context.supabase
      .from("user_cards")
      .update({ is_primary: true })
      .eq("id", data.card_id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const setCardFreeze = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z.object({ card_id: z.string().uuid(), frozen: z.boolean() }).parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { data: card } = await context.supabase
      .from("user_cards")
      .select("status")
      .eq("id", data.card_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!card) throw new Error("Card not found.");
    if (card.status === "pending") throw new Error("Activate the card before freezing it.");

    const { error } = await context.supabase
      .from("user_cards")
      .update({ status: data.frozen ? "frozen" : "active" })
      .eq("id", data.card_id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Returns the full PAN/CVV for a card the caller owns. Vault read happens server-side only. */
export const revealCardSecrets = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ card_id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { data: card, error } = await context.supabase
      .from("user_cards")
      .select("id, status")
      .eq("id", data.card_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!card) throw new Error("Card not found.");
    if (card.status === "cancelled") throw new Error("This card has been cancelled.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: secret, error: secretError } = await supabaseAdmin
      .from("card_secrets")
      .select("card_number, cvv")
      .eq("card_id", card.id)
      .maybeSingle();
    if (secretError) throw new Error(secretError.message);
    if (!secret) throw new Error("Card details are unavailable for this card.");

    return { card_number: secret.card_number, cvv: secret.cvv };
  });
