import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { formatCents } from "@/lib/money";
import type { Database } from "@/integrations/supabase/types";

export type AdminTransaction = Database["public"]["Tables"]["transactions"]["Row"];
export type AdminProfile = Database["public"]["Tables"]["profiles"]["Row"];
export type AdminKyc = Database["public"]["Tables"]["kyc_submissions"]["Row"];
export type AdminGateway = Database["public"]["Tables"]["payment_methods"]["Row"];
export type AdminCardProduct = Database["public"]["Tables"]["card_products"]["Row"];
export type AdminMiningPlan = Database["public"]["Tables"]["mining_plans"]["Row"];
export type AdminWheelSegment = Database["public"]["Tables"]["wheel_segments"]["Row"];

async function assertAdmin(context: { supabase: any; userId: string }) {
  try {
    const { data, error } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) {
      console.error(`[Admin Auth Error] has_role RPC failed for user ${context.userId}:`, error);
      throw new Error(`Authorization check failed: ${error.message}`);
    }
    if (!data) {
      console.warn(`[Admin Auth Forbidden] User ${context.userId} attempted admin access without 'admin' role.`);
      throw new Error("You do not have administrator access.");
    }
  } catch (err: any) {
    console.error(`[Admin Auth System Failure] Unexpected error checking admin status:`, err);
    throw err;
  }
}

/** Whether the caller is an admin, and whether any admin exists at all. */
export const getAdminContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count } = await supabaseAdmin
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "admin");
    return { isAdmin: Boolean(isAdmin), adminExists: (count ?? 0) > 0 };
  });

/** First signed-in user can claim the admin role when the console has no owner yet. */
export const claimAdminRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("claim_admin_role");
    if (error) throw new Error(error.message);
    if (!data) throw new Error("An administrator already exists for this workspace.");
    return { ok: true };
  });

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const sb = context.supabase;

    const [users, pendingKyc, pendingTx, cards, subs, wallets, recent] = await Promise.all([
      sb.from("profiles").select("id", { count: "exact", head: true }),
      sb.from("kyc_submissions").select("id", { count: "exact", head: true }).eq("status", "pending"),
      sb.from("transactions").select("id", { count: "exact", head: true }).eq("status", "pending"),
      sb.from("user_cards").select("id", { count: "exact", head: true }),
      sb.from("mining_subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
      sb.from("wallets").select("balance_cents, locked_cents"),
      sb.from("transactions").select("*").order("created_at", { ascending: false }).limit(10),
    ]);

    const balances = (wallets.data ?? []) as { balance_cents: number; locked_cents: number }[];
    return {
      users: users.count ?? 0,
      pendingKyc: pendingKyc.count ?? 0,
      pendingTx: pendingTx.count ?? 0,
      cards: cards.count ?? 0,
      activeMiners: subs.count ?? 0,
      totalBalanceCents: balances.reduce((a, b) => a + Number(b.balance_cents ?? 0), 0),
      lockedCents: balances.reduce((a, b) => a + Number(b.locked_cents ?? 0), 0),
      recent: (recent.data ?? []) as AdminTransaction[],
    };
  });

/* ------------------------------------------------------------------ users */

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const [{ data: profiles }, { data: wallets }, { data: roles }, { data: cards }] = await Promise.all([
      context.supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(500),
      context.supabase.from("wallets").select("user_id, balance_cents, locked_cents, currency"),
      context.supabase.from("user_roles").select("user_id, role"),
      context.supabase.from("user_cards").select("user_id, status"),
    ]);

    const walletMap = new Map((wallets ?? []).map((w: any) => [w.user_id, w]));
    const roleMap = new Map<string, string[]>();
    for (const r of roles ?? []) {
      roleMap.set(r.user_id, [...(roleMap.get(r.user_id) ?? []), r.role]);
    }
    const cardMap = new Map<string, number>();
    for (const c of cards ?? []) cardMap.set(c.user_id, (cardMap.get(c.user_id) ?? 0) + 1);

    return (profiles ?? []).map((p: AdminProfile) => ({
      profile: p,
      wallet: walletMap.get(p.id) ?? null,
      roles: roleMap.get(p.id) ?? [],
      cards: cardMap.get(p.id) ?? 0,
    }));
  });

export const adminGetUser = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ user_id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const sb = context.supabase;
    const [profile, wallet, txs, kyc, cards, subs, roles] = await Promise.all([
      sb.from("profiles").select("*").eq("id", data.user_id).maybeSingle(),
      sb.from("wallets").select("*").eq("user_id", data.user_id).maybeSingle(),
      sb.from("transactions").select("*").eq("user_id", data.user_id).order("created_at", { ascending: false }).limit(50),
      sb.from("kyc_submissions").select("*").eq("user_id", data.user_id).order("created_at", { ascending: false }),
      sb.from("user_cards").select("*").eq("user_id", data.user_id),
      sb.from("mining_subscriptions").select("*").eq("user_id", data.user_id),
      sb.from("user_roles").select("role").eq("user_id", data.user_id),
    ]);
    return {
      profile: profile.data,
      wallet: wallet.data,
      transactions: txs.data ?? [],
      kyc: kyc.data ?? [],
      cards: cards.data ?? [],
      subscriptions: subs.data ?? [],
      roles: (roles.data ?? []).map((r: any) => r.role as string),
    };
  });

export const adminAdjustWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        amount_cents: z.number().int().refine((n) => n !== 0, "Amount must not be zero"),
        reason: z.string().trim().max(300).optional(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: wallet, error } = await context.supabase.rpc("admin_adjust_wallet", {
      _user_id: data.user_id,
      _amount_cents: data.amount_cents,
      _reason: data.reason ?? undefined,
    });
    if (error) throw new Error(error.message);

    // Send email notification via Resend
    try {
      const { data: profile } = await context.supabase.from("profiles").select("email, full_name").eq("id", data.user_id).single();
      if (profile?.email) {
        const type = data.amount_cents > 0 ? "credited to" : "debited from";
        const absAmount = formatCents(Math.abs(data.amount_cents));
        const html = `
          <div style="font-family: sans-serif; padding: 20px; color: #1f2937; line-height: 1.6;">
            <h2 style="color: #047857; margin-bottom: 16px;">Wallet Update</h2>
            <p>Hello ${profile.full_name || "Member"},</p>
            <p>An amount of <strong>${absAmount}</strong> has been ${type} your wallet account.</p>
            ${data.reason ? `<p><strong>Reason:</strong> ${data.reason}</p>` : ""}
            <p style="margin-top: 24px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 12px;">This is a system transaction receipt from Global Next Pay.</p>
          </div>
        `;
        const { sendTransactionEmail } = await import("./email");
        await sendTransactionEmail({
          to: profile.email,
          subject: `Wallet Update: ${absAmount} ${data.amount_cents > 0 ? "Credited" : "Debited"}`,
          html,
        });
      }
    } catch (err) {
      console.error("[Email Notification Failure] Failed to send adjustment notification:", err);
    }

    return wallet;
  });

export const adminSetRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        role: z.enum(["admin", "moderator", "user"]),
        grant: z.boolean(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.rpc("admin_set_role", {
      _user_id: data.user_id,
      _role: data.role,
      _grant: data.grant,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminUpdateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        user_id: z.string().uuid(),
        full_name: z.string().trim().max(120).optional(),
        kyc_status: z.enum(["not_started", "pending", "approved", "rejected"]).optional(),
        card_activated: z.boolean().optional(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { user_id, ...patch } = data;
    const { error } = await context.supabase.from("profiles").update(patch).eq("id", user_id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ----------------------------------------------------------- transactions */

export const adminListTransactions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const [{ data: txs, error }, { data: profiles }] = await Promise.all([
      context.supabase.from("transactions").select("*").order("created_at", { ascending: false }).limit(300),
      context.supabase.from("profiles").select("id, full_name, email, account_no"),
    ]);
    if (error) throw new Error(error.message);
    const map = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    return (txs ?? []).map((t: AdminTransaction) => ({ tx: t, user: map.get(t.user_id) ?? null }));
  });

export const adminReviewTransaction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        tx_id: z.string().uuid(),
        decision: z.enum(["approved", "rejected"]),
        admin_note: z.string().trim().max(300).optional(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase.rpc("admin_review_transaction", {
      _tx_id: data.tx_id,
      _decision: data.decision,
      _admin_note: data.admin_note ?? undefined,
    });
    if (error) throw new Error(error.message);

    // Send email notification via Resend
    try {
      if (row?.user_id) {
        const { data: profile } = await context.supabase.from("profiles").select("email, full_name").eq("id", row.user_id).single();
        if (profile?.email) {
          const isApproved = data.decision === "approved";
          const subject = `Transaction ${isApproved ? "Approved" : "Rejected"}`;
          const amountStr = formatCents(Number(row.amount_cents), row.currency);
          const html = `
            <div style="font-family: sans-serif; padding: 20px; color: #1f2937; line-height: 1.6;">
              <h2 style="color: ${isApproved ? "#047857" : "#dc2626"}; margin-bottom: 16px;">Transaction Status Update</h2>
              <p>Hello ${profile.full_name || "Member"},</p>
              <p>Your transaction request for <strong>${amountStr}</strong> has been <strong>${isApproved ? "Approved & Completed" : "Rejected"}</strong>.</p>
              ${row.reference ? `<p><strong>Reference:</strong> <code>${row.reference}</code></p>` : ""}
              ${data.admin_note ? `<p><strong>Note:</strong> ${data.admin_note}</p>` : ""}
              <p style="margin-top: 24px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 12px;">Thank you,<br>Global Next Pay Treasury Team</p>
            </div>
          `;
          const { sendTransactionEmail } = await import("./email");
          await sendTransactionEmail({ to: profile.email, subject, html });
        }
      }
    } catch (err) {
      console.error("[Email Notification Failure] Failed to send transaction review notification:", err);
    }

    return row;
  });

/* ------------------------------------------------------------------- kyc */

export const adminListKyc = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const [{ data: rows, error }, { data: profiles }] = await Promise.all([
      context.supabase.from("kyc_submissions").select("*").order("created_at", { ascending: false }).limit(200),
      context.supabase.from("profiles").select("id, full_name, email, account_no, country_code"),
    ]);
    if (error) throw new Error(error.message);
    const map = new Map((profiles ?? []).map((p: any) => [p.id, p]));
    return (rows ?? []).map((k: AdminKyc) => ({ kyc: k, user: map.get(k.user_id) ?? null }));
  });

export const adminReviewKyc = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        submission_id: z.string().uuid(),
        decision: z.enum(["approved", "rejected"]),
        notes: z.string().trim().max(500).optional(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: row, error } = await context.supabase.rpc("admin_review_kyc", {
      _submission_id: data.submission_id,
      _decision: data.decision,
      _notes: data.notes ?? undefined,
    });
    if (error) throw new Error(error.message);

    // Send email notification via Resend
    try {
      if (row?.user_id) {
        const { data: profile } = await context.supabase.from("profiles").select("email, full_name").eq("id", row.user_id).single();
        if (profile?.email) {
          const isApproved = data.decision === "approved";
          const subject = isApproved ? "Verification Approved" : "Verification Action Required";
          const html = `
            <div style="font-family: sans-serif; padding: 20px; color: #1f2937; line-height: 1.6;">
              <h2 style="color: ${isApproved ? "#047857" : "#dc2626"}; margin-bottom: 16px;">Identity Verification Update</h2>
              <p>Hello ${profile.full_name || "Member"},</p>
              <p>Your identity verification request has been <strong>${data.decision}</strong>.</p>
              ${data.notes ? `<p><strong>Reviewer Notes:</strong> ${data.notes}</p>` : ""}
              <p style="margin-top: 24px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 12px;">Thank you,<br>Global Next Pay Compliance Team</p>
            </div>
          `;
          const { sendTransactionEmail } = await import("./email");
          await sendTransactionEmail({ to: profile.email, subject, html });
        }
      }
    } catch (err) {
      console.error("[Email Notification Failure] Failed to send KYC review notification:", err);
    }

    return row;
  });

/** Short-lived signed URL for a KYC document in the private bucket. */
export const adminSignKycDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ path: z.string().min(1).max(500) }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed, error } = await supabaseAdmin.storage
      .from("kyc-documents")
      .createSignedUrl(data.path, 300);
    if (error) throw new Error(error.message);
    return { url: signed?.signedUrl ?? null };
  });

/* -------------------------------------------------------------- gateways */

const fieldSchema = z.object({
  key: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(120),
  type: z.enum(["text", "textarea", "number", "date", "select"]),
  required: z.boolean().optional(),
  options: z.array(z.string().max(80)).optional(),
  placeholder: z.string().max(160).optional(),
  help: z.string().max(240).optional(),
});

const gatewaySchema = z.object({
  id: z.string().uuid().optional(),
  kind: z.enum(["deposit", "withdrawal"]),
  type: z.enum(["bank", "crypto", "ewallet", "other"]),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(400).optional().nullable(),
  instructions: z.string().trim().max(2000).optional().nullable(),
  wallet_address: z.string().trim().max(200).optional().nullable(),
  qr_image_url: z.string().trim().max(500).optional().nullable(),
  fields: z.array(fieldSchema).default([]),
  min_cents: z.number().int().nonnegative(),
  max_cents: z.number().int().positive(),
  fee_percent: z.number().min(0).max(100),
  fee_flat_cents: z.number().int().nonnegative(),
  processing_time: z.string().trim().max(120).optional().nullable(),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
});

export const adminListGateways = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("payment_methods")
      .select("*")
      .order("kind", { ascending: true })
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminGateway[];
  });

export const adminSaveGateway = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => gatewaySchema.parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, ...payload } = data;
    const query = id
      ? context.supabase.from("payment_methods").update(payload).eq("id", id).select("*").single()
      : context.supabase.from("payment_methods").insert(payload).select("*").single();
    const { data: row, error } = await query;
    if (error) throw new Error(error.message);
    return row as AdminGateway;
  });

export const adminDeleteGateway = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("payment_methods").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* -------------------------------------------------- cards & mining plans */

const cardProductSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  tier: z.string().trim().min(2).max(40),
  scheme: z.string().trim().min(2).max(30),
  price_cents: z.number().int().nonnegative(),
  monthly_fee_cents: z.number().int().nonnegative(),
  daily_limit_cents: z.number().int().nonnegative(),
  monthly_limit_cents: z.number().int().nonnegative(),
  features: z.array(z.string().max(160)).default([]),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
});

export const adminSaveCardProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => cardProductSchema.parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, ...payload } = data;
    const query = id
      ? context.supabase.from("card_products").update(payload).eq("id", id).select("*").single()
      : context.supabase.from("card_products").insert(payload).select("*").single();
    const { data: row, error } = await query;
    if (error) throw new Error(error.message);
    return row as AdminCardProduct;
  });

export const adminListCardProducts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("card_products")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminCardProduct[];
  });

const miningPlanSchema = z.object({
  id: z.string().uuid().optional(),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  price_cents: z.number().int().nonnegative(),
  daily_return_cents: z.number().int().nonnegative(),
  hash_rate: z.string().trim().max(60),
  duration_days: z.number().int().min(1).max(3650),
  features: z.array(z.string().max(160)).default([]),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
});

export const adminListMiningPlans = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await context.supabase
      .from("mining_plans")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as AdminMiningPlan[];
  });

export const adminSaveMiningPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => miningPlanSchema.parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, ...payload } = data;
    const query = id
      ? context.supabase.from("mining_plans").update(payload).eq("id", id).select("*").single()
      : context.supabase.from("mining_plans").insert(payload).select("*").single();
    const { data: row, error } = await query;
    if (error) throw new Error(error.message);
    return row as AdminMiningPlan;
  });

/* -------------------------------------------------------------- settings */

const settingsSchema = z.object({
  brand: z.object({
    name: z.string().trim().min(1).max(80),
    short_name: z.string().trim().min(1).max(20),
    tagline: z.string().trim().max(200),
    support_email: z.string().trim().email(),
  }),
  currency: z.object({ code: z.string().trim().length(3), symbol: z.string().trim().min(1).max(4) }),
  bonuses: z.object({ signup_bonus: z.number().min(0), referral_bonus: z.number().min(0) }),
  fees: z.object({
    withdrawal_percent: z.number().min(0).max(100),
    transfer_percent: z.number().min(0).max(100),
    deposit_percent: z.number().min(0).max(100),
  }),
  captcha: z.object({
    enabled: z.boolean(),
    site_key: z.string().trim().optional().nullable(),
    secret_key: z.string().trim().optional().nullable(),
  }),
  cookies: z.object({
    consent_enabled: z.boolean(),
    privacy_policy_url: z.string().trim().optional().nullable(),
    expiry_days: z.number().int().min(1).max(365),
  }),
});

export const adminSaveSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => settingsSchema.parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const rows = Object.entries(data).map(([key, value]) => ({
      key,
      value: value as never,
      is_public: true,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await context.supabase.from("site_settings").upsert(rows, { onConflict: "key" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ------------------------------------------------------------ lucky wheel */

const segmentSchema = z.object({
  id: z.string().uuid().optional(),
  label: z.string().trim().min(1).max(40),
  prize_cents: z.number().int().nonnegative(),
  weight: z.number().int().min(0).max(1000),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour such as #0f766e"),
  is_active: z.boolean(),
  sort_order: z.number().int().min(0).max(999),
});

export const adminListWheelSegments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const [{ data, error }, { data: spins }] = await Promise.all([
      context.supabase.from("wheel_segments").select("*").order("sort_order", { ascending: true }),
      context.supabase
        .from("wheel_spins")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(30),
    ]);
    if (error) throw new Error(error.message);
    return {
      segments: (data ?? []) as AdminWheelSegment[],
      recentSpins: spins ?? [],
    };
  });

export const adminSaveWheelSegment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => segmentSchema.parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { id, ...payload } = data;
    const query = id
      ? context.supabase.from("wheel_segments").update(payload).eq("id", id).select("*").single()
      : context.supabase.from("wheel_segments").insert(payload).select("*").single();
    const { data: row, error } = await query;
    if (error) throw new Error(error.message);
    return row as AdminWheelSegment;
  });

export const adminDeleteWheelSegment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ id: z.string().uuid() }).parse(raw))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("wheel_segments").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
