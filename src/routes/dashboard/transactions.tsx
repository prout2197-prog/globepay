import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { Loader2, Receipt, X } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { Button } from "@/components/ui/button";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, STATUS_TONE, TX_LABEL } from "@/lib/money";
import { cancelMyRequest, listMyTransactions } from "@/lib/wallet.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/transactions")({
  head: () => ({
    meta: [
      { title: "Transactions — Global Next Pay" },
      { name: "description", content: "Deposits, transfers, withdrawals and adjustments." },
      { property: "og:title", content: "Transactions — Global Next Pay" },
      { property: "og:description", content: "Deposits, transfers, withdrawals and adjustments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <TransactionsPage />
    </RequireAuth>
  ),
});

const TABS = [
  { key: "all", label: "All activity", types: [] as string[] },
  { key: "deposit", label: "Deposits", types: ["deposit"] },
  { key: "transfer", label: "Wallet transfers", types: ["transfer_in", "transfer_out"] },
  { key: "withdrawal", label: "Withdrawals", types: ["withdrawal"] },
  { key: "other", label: "Adjustments", types: ["mining_payout", "bonus", "fee", "adjustment", "card_fee"] },
];

function TransactionsPage() {
  const fetchTxs = useServerFn(listMyTransactions);
  const cancel = useServerFn(cancelMyRequest);
  const op = useOperation();
  const qc = useQueryClient();
  const [tab, setTab] = useState("all");

  const { data, isLoading } = useQuery({ queryKey: ["my-transactions"], queryFn: () => fetchTxs() });

  const rows = useMemo(() => {
    const list = data ?? [];
    const active = TABS.find((t) => t.key === tab);
    if (!active || active.types.length === 0) return list;
    return list.filter((t) => active.types.includes(t.type));
  }, [data, tab]);

  async function onCancel(id: string) {
    await op.run({
      title: "Cancel request",
      success: "Request cancelled and any held funds released.",
      action: async () => {
        await cancel({ data: { transaction_id: id } });
      },
      onAcknowledge: () => {
        void qc.invalidateQueries({ queryKey: ["my-transactions"] });
        void qc.invalidateQueries({ queryKey: ["wallet-summary"] });
      },
    });
  }

  return (
    <DashboardShell title="Transactions" subtitle="A full ledger of every movement on your account.">
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              "rounded-full px-4 py-2 text-xs tracking-wide transition-colors",
              tab === t.key
                ? "bg-secondary text-foreground ring-1 ring-gold/40"
                : "text-muted-foreground hover:bg-secondary/60",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid h-56 place-items-center rounded-3xl border bg-card/60">
          <Loader2 className="h-5 w-5 animate-spin text-gold" />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-3xl border bg-card/60 p-14 text-center">
          <Receipt className="mx-auto h-7 w-7 text-muted-foreground" />
          <p className="mt-4 text-sm text-muted-foreground">No records in this view yet.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border bg-card/60">
          <div className="divide-y">
            {rows.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.02, 0.3) }}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-sm tracking-tight">{TX_LABEL[t.type] ?? t.type}</p>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[0.58rem] uppercase tracking-[0.18em] ring-1",
                        STATUS_TONE[t.status] ?? STATUS_TONE.cancelled,
                      )}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">
                    {t.reference} · {t.method_name ?? "—"} ·{" "}
                    {new Date(t.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  {t.admin_note && <p className="mt-1 text-xs text-amber-400/90">Note: {t.admin_note}</p>}
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p
                      className={cn(
                        "font-mono text-sm tabular-nums",
                        ["deposit", "transfer_in", "bonus", "mining_payout"].includes(t.type)
                          ? "text-emerald-400"
                          : "text-foreground",
                      )}
                    >
                      {["deposit", "transfer_in", "bonus", "mining_payout"].includes(t.type) ? "+" : "−"}
                      {formatCents(t.amount_cents)}
                    </p>
                    {t.fee_cents > 0 && (
                      <p className="text-[0.65rem] text-muted-foreground">fee {formatCents(t.fee_cents)}</p>
                    )}
                  </div>
                  {t.status === "pending" && (
                    <Button variant="ghost" size="sm" onClick={() => onCancel(t.id)}>
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
