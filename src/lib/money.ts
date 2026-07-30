/** Currency + form-field helpers shared by client and server. */

export function formatCents(cents: number | null | undefined, currency = "USD") {
  const value = (cents ?? 0) / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function toCents(input: string | number) {
  const n = typeof input === "number" ? input : Number(String(input).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export type GatewayField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "number" | "date" | "select";
  required?: boolean;
  options?: string[];
  placeholder?: string;
  help?: string;
};

export function parseFields(raw: unknown): GatewayField[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((f): f is Record<string, unknown> => !!f && typeof f === "object")
    .map((f) => ({
      key: String(f.key ?? ""),
      label: String(f.label ?? f.key ?? ""),
      type: (["text", "textarea", "number", "date", "select"].includes(String(f.type))
        ? String(f.type)
        : "text") as GatewayField["type"],
      required: Boolean(f.required),
      options: Array.isArray(f.options) ? f.options.map(String) : undefined,
      placeholder: f.placeholder ? String(f.placeholder) : undefined,
      help: f.help ? String(f.help) : undefined,
    }))
    .filter((f) => f.key.length > 0);
}

export function computeFee(amountCents: number, percent: number, flatCents: number) {
  return Math.max(0, Math.round((amountCents * percent) / 100) + flatCents);
}

export const TX_LABEL: Record<string, string> = {
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  transfer_in: "Transfer in",
  transfer_out: "Transfer out",
  mining_payout: "Mining payout",
  bonus: "Bonus",
  fee: "Fee",
  adjustment: "Adjustment",
  card_fee: "Card fee",
};

export const STATUS_TONE: Record<string, string> = {
  pending: "bg-amber-500/12 text-amber-400 ring-amber-500/25",
  approved: "bg-emerald-500/12 text-emerald-400 ring-emerald-500/25",
  completed: "bg-emerald-500/12 text-emerald-400 ring-emerald-500/25",
  rejected: "bg-red-500/12 text-red-400 ring-red-500/25",
  cancelled: "bg-muted text-muted-foreground ring-border",
};
