import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { computeFee, parseFields } from "@/lib/money";

export type PaymentMethod = Database["public"]["Tables"]["payment_methods"]["Row"];
export type Transaction = Database["public"]["Tables"]["transactions"]["Row"];
export type Wallet = Database["public"]["Tables"]["wallets"]["Row"];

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

/** Public list of active manual gateways for a given direction. */
export const listGateways = createServerFn({ method: "GET" })
  .inputValidator((raw: unknown) => z.object({ kind: z.enum(["deposit", "withdrawal"]) }).parse(raw))
  .handler(async ({ data }) => {
    const { data: rows, error } = await publicClient()
      .from("payment_methods")
      .select("*")
      .eq("kind", data.kind)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const getWalletSummary = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: wallet }, { data: profile }, { data: txs }] = await Promise.all([
      context.supabase.from("wallets").select("*").eq("user_id", context.userId).maybeSingle(),
      context.supabase
        .from("profiles")
        .select("full_name, account_no, kyc_status, card_activated, account_type, country_code")
        .eq("id", context.userId)
        .maybeSingle(),
      context.supabase
        .from("transactions")
        .select("*")
        .eq("user_id", context.userId)
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

    if (!wallet) {
      const { data: created } = await context.supabase
        .from("wallets")
        .insert({ user_id: context.userId })
        .select("*")
        .maybeSingle();
      return { wallet: created, profile, recent: txs ?? [] };
    }

    return { wallet, profile, recent: txs ?? [] };
  });

export const listMyTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("transactions")
      .select("*")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const requestSchema = z.object({
  method_id: z.string().uuid(),
  amount_cents: z.number().int().positive().max(100_000_000_00),
  details: z.record(z.string(), z.string().max(500)).default({}),
  note: z.string().trim().max(300).optional(),
});

function validateAgainstMethod(method: PaymentMethod, amount: number, details: Record<string, string>) {
  if (amount < method.min_cents) throw new Error("Amount is below the minimum for this method.");
  if (amount > method.max_cents) throw new Error("Amount exceeds the maximum for this method.");
  for (const field of parseFields(method.fields)) {
    if (field.required && !String(details[field.key] ?? "").trim()) {
      throw new Error(`${field.label} is required.`);
    }
  }
}

export const createDepositRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => requestSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const { data: method } = await context.supabase
      .from("payment_methods")
      .select("*")
      .eq("id", data.method_id)
      .eq("kind", "deposit")
      .eq("is_active", true)
      .maybeSingle();
    if (!method) throw new Error("That deposit method is unavailable.");

    validateAgainstMethod(method, data.amount_cents, data.details);
    const fee = computeFee(data.amount_cents, Number(method.fee_percent), Number(method.fee_flat_cents));

    const { data: inserted, error } = await context.supabase
      .from("transactions")
      .insert({
        user_id: context.userId,
        type: "deposit",
        status: "pending",
        amount_cents: data.amount_cents,
        fee_cents: fee,
        net_cents: data.amount_cents - fee,
        method_id: method.id,
        method_name: method.name,
        details: data.details,
        note: data.note ?? null,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return inserted;
  });

export const createWithdrawalRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => requestSchema.parse(raw))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("kyc_status, card_activated")
      .eq("id", context.userId)
      .maybeSingle();
    if (profile?.kyc_status !== "approved") {
      throw new Error("Identity verification must be approved before you can withdraw.");
    }
    if (!profile?.card_activated) {
      throw new Error("Activate a virtual card before requesting a payout.");
    }

    const { data: method } = await context.supabase
      .from("payment_methods")
      .select("*")
      .eq("id", data.method_id)
      .eq("kind", "withdrawal")
      .eq("is_active", true)
      .maybeSingle();
    if (!method) throw new Error("That withdrawal method is unavailable.");

    validateAgainstMethod(method, data.amount_cents, data.details);
    const fee = computeFee(data.amount_cents, Number(method.fee_percent), Number(method.fee_flat_cents));

    const { data: wallet } = await context.supabase
      .from("wallets")
      .select("balance_cents, locked_cents")
      .eq("user_id", context.userId)
      .maybeSingle();
    const available = (wallet?.balance_cents ?? 0) - (wallet?.locked_cents ?? 0);
    if (data.amount_cents > available) throw new Error("Insufficient available balance.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: lockError } = await supabaseAdmin
      .from("wallets")
      .update({ locked_cents: (wallet?.locked_cents ?? 0) + data.amount_cents })
      .eq("user_id", context.userId);
    if (lockError) throw new Error(lockError.message);

    const { data: inserted, error } = await context.supabase
      .from("transactions")
      .insert({
        user_id: context.userId,
        type: "withdrawal",
        status: "pending",
        amount_cents: data.amount_cents,
        fee_cents: fee,
        net_cents: data.amount_cents - fee,
        method_id: method.id,
        method_name: method.name,
        details: data.details,
        note: data.note ?? null,
      })
      .select("*")
      .single();
    if (error) {
      await supabaseAdmin
        .from("wallets")
        .update({ locked_cents: wallet?.locked_cents ?? 0 })
        .eq("user_id", context.userId);
      throw new Error(error.message);
    }
    return inserted;
  });

export const transferToAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        account_no: z.string().trim().min(4).max(24),
        amount_cents: z.number().int().positive(),
        note: z.string().trim().max(200).optional(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("account_no, full_name, card_activated")
      .eq("id", context.userId)
      .maybeSingle();
    if (!profile?.card_activated) {
      throw new Error("Activate a virtual card before moving funds.");
    }
    if (profile.account_no === data.account_no) {
      throw new Error("You cannot transfer to your own account.");
    }

    const { data: wallet } = await context.supabase
      .from("wallets")
      .select("balance_cents, locked_cents")
      .eq("user_id", context.userId)
      .maybeSingle();
    const available = (wallet?.balance_cents ?? 0) - (wallet?.locked_cents ?? 0);
    if (data.amount_cents > available) throw new Error("Insufficient available balance.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: recipient } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, account_no")
      .eq("account_no", data.account_no)
      .maybeSingle();
    if (!recipient) throw new Error("No account found with that number.");

    const { data: recipientWallet } = await supabaseAdmin
      .from("wallets")
      .select("balance_cents")
      .eq("user_id", recipient.id)
      .maybeSingle();

    const { error: debitError } = await supabaseAdmin
      .from("wallets")
      .update({ balance_cents: (wallet?.balance_cents ?? 0) - data.amount_cents })
      .eq("user_id", context.userId);
    if (debitError) throw new Error(debitError.message);

    const { error: creditError } = await supabaseAdmin
      .from("wallets")
      .update({ balance_cents: (recipientWallet?.balance_cents ?? 0) + data.amount_cents })
      .eq("user_id", recipient.id);
    if (creditError) {
      await supabaseAdmin
        .from("wallets")
        .update({ balance_cents: wallet?.balance_cents ?? 0 })
        .eq("user_id", context.userId);
      throw new Error(creditError.message);
    }

    await supabaseAdmin.from("transactions").insert([
      {
        user_id: context.userId,
        type: "transfer_out",
        status: "completed",
        amount_cents: data.amount_cents,
        net_cents: data.amount_cents,
        method_name: "Wallet transfer",
        counterparty_account: recipient.account_no,
        note: data.note ?? null,
      },
      {
        user_id: recipient.id,
        type: "transfer_in",
        status: "completed",
        amount_cents: data.amount_cents,
        net_cents: data.amount_cents,
        method_name: "Wallet transfer",
        counterparty_account: profile.account_no,
        note: data.note ?? null,
      },
    ]);

    return { ok: true, recipient: recipient.full_name ?? recipient.account_no };
  });

export const cancelMyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ transaction_id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    const { data: tx } = await context.supabase
      .from("transactions")
      .select("*")
      .eq("id", data.transaction_id)
      .eq("user_id", context.userId)
      .maybeSingle();
    if (!tx) throw new Error("Request not found.");
    if (tx.status !== "pending") throw new Error("Only pending requests can be cancelled.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("transactions")
      .update({ status: "cancelled" })
      .eq("id", tx.id);
    if (error) throw new Error(error.message);

    if (tx.type === "withdrawal") {
      const { data: wallet } = await supabaseAdmin
        .from("wallets")
        .select("locked_cents")
        .eq("user_id", context.userId)
        .maybeSingle();
      await supabaseAdmin
        .from("wallets")
        .update({ locked_cents: Math.max(0, (wallet?.locked_cents ?? 0) - tx.amount_cents) })
        .eq("user_id", context.userId);
    }

    return { ok: true };
  });
