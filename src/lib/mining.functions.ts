import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type MiningPlan = Database["public"]["Tables"]["mining_plans"]["Row"];
export type MiningSubscription = Database["public"]["Tables"]["mining_subscriptions"]["Row"];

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

export const listMiningPlans = createServerFn({ method: "GET" }).handler(async () => {
  const { data, error } = await publicClient()
    .from("mining_plans")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
});

export const listMySubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("mining_subscriptions")
      .select("*, plan:mining_plans(*)")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const purchaseMiningPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ plan_code: z.string().min(2).max(40) }).parse(raw))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("card_activated")
      .eq("id", context.userId)
      .maybeSingle();
    if (!profile?.card_activated) {
      throw new Error("Activate a virtual card before subscribing to a mining plan.");
    }

    const { data: plan } = await context.supabase
      .from("mining_plans")
      .select("*")
      .eq("code", data.plan_code)
      .eq("is_active", true)
      .maybeSingle();
    if (!plan) throw new Error("That mining package is unavailable.");

    const { data: wallet } = await context.supabase
      .from("wallets")
      .select("balance_cents, locked_cents")
      .eq("user_id", context.userId)
      .maybeSingle();
    const available = (wallet?.balance_cents ?? 0) - (wallet?.locked_cents ?? 0);
    if (plan.price_cents > available) {
      throw new Error("Your available balance does not cover this package.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: debitError } = await supabaseAdmin
      .from("wallets")
      .update({ balance_cents: (wallet?.balance_cents ?? 0) - plan.price_cents })
      .eq("user_id", context.userId);
    if (debitError) throw new Error(debitError.message);

    const ends = new Date(Date.now() + plan.duration_days * 86_400_000).toISOString();
    const { data: sub, error } = await supabaseAdmin
      .from("mining_subscriptions")
      .insert({
        user_id: context.userId,
        plan_id: plan.id,
        status: "active",
        invested_cents: plan.price_cents,
        daily_return_cents: plan.daily_return_cents,
        ends_at: ends,
      })
      .select("*")
      .single();
    if (error) {
      await supabaseAdmin
        .from("wallets")
        .update({ balance_cents: wallet?.balance_cents ?? 0 })
        .eq("user_id", context.userId);
      throw new Error(error.message);
    }

    await supabaseAdmin.from("transactions").insert({
      user_id: context.userId,
      type: "adjustment",
      status: "completed",
      amount_cents: plan.price_cents,
      net_cents: plan.price_cents,
      method_name: `${plan.name} subscription`,
      note: `Mining package activated until ${new Date(ends).toDateString()}`,
    });

    return sub;
  });
