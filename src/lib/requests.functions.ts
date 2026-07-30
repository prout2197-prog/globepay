import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export type MoneyRequest = Database["public"]["Tables"]["money_requests"]["Row"];

export type Counterparty = {
  id: string;
  full_name: string | null;
  account_no: string;
};

/** Resolve a member by account number or email so the requester can confirm before sending. */
export const lookupAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) => z.object({ query: z.string().trim().min(3).max(120) }).parse(raw))
  .handler(async ({ data, context }): Promise<Counterparty> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const term = data.query.trim();
    const column = term.includes("@") ? "email" : "account_no";
    const { data: row, error } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, account_no")
      .eq(column, term)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("No member found with that account number or email.");
    if (row.id === context.userId) throw new Error("You cannot request money from yourself.");
    return row as Counterparty;
  });

export const listMyRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: rows, error } = await context.supabase
      .from("money_requests")
      .select("*")
      .or(`requester_id.eq.${context.userId},payer_id.eq.${context.userId}`)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);

    const list = (rows ?? []) as MoneyRequest[];
    const ids = Array.from(new Set(list.flatMap((r) => [r.requester_id, r.payer_id])));
    const names = new Map<string, Counterparty>();
    if (ids.length) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profiles } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, account_no")
        .in("id", ids);
      for (const p of profiles ?? []) names.set(p.id, p as Counterparty);
    }

    const decorate = (r: MoneyRequest, otherId: string) => ({
      request: r,
      other: names.get(otherId) ?? null,
    });

    return {
      incoming: list.filter((r) => r.payer_id === context.userId).map((r) => decorate(r, r.requester_id)),
      outgoing: list.filter((r) => r.requester_id === context.userId).map((r) => decorate(r, r.payer_id)),
    };
  });

export const createMoneyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        payer_id: z.string().uuid(),
        amount_cents: z.number().int().positive().max(100_000_000_00),
        note: z.string().trim().max(300).optional(),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    if (data.payer_id === context.userId) throw new Error("You cannot request money from yourself.");
    const { data: row, error } = await context.supabase
      .from("money_requests")
      .insert({
        requester_id: context.userId,
        payer_id: data.payer_id,
        amount_cents: data.amount_cents,
        note: data.note ?? null,
        status: "pending",
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return row as MoneyRequest;
  });

export const respondMoneyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((raw: unknown) =>
    z
      .object({
        request_id: z.string().uuid(),
        decision: z.enum(["approved", "declined", "cancelled"]),
      })
      .parse(raw),
  )
  .handler(async ({ data, context }) => {
    const { data: row, error } = await context.supabase.rpc("respond_money_request", {
      _request_id: data.request_id,
      _decision: data.decision,
    });
    if (error) throw new Error(error.message);
    return row as MoneyRequest;
  });