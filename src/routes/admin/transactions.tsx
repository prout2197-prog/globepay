import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, Loader2, X } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, STATUS_TONE, TX_LABEL } from "@/lib/money";
import { adminListTransactions, adminReviewTransaction } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/transactions")({
  head: () => ({
    meta: [
      { title: "Money Queue | Global Next Pay Admin" },
      { name: "description", content: "Approve or reject deposits, payouts and ledger movements." },
      { property: "og:title", content: "Money Queue | Global Next Pay Admin" },
      { property: "og:description", content: "Approve or reject deposits, payouts and ledger movements." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TransactionsPage,
});

const FILTERS = ["pending", "completed", "rejected", "all"] as const;

function TransactionsPage() {
  const list = useServerFn(adminListTransactions);
  const review = useServerFn(adminReviewTransaction);
  const op = useOperation();
  const qc = useQueryClient();

  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("pending");
  const [note, setNote] = useState<Record<string, string>>({});

  const query = useQuery({ queryKey: ["admin-transactions"], queryFn: () => list() });

  const rows = useMemo(() => {
    const all = query.data ?? [];
    return filter === "all" ? all : all.filter((r) => r.tx.status === filter);
  }, [query.data, filter]);

  function decide(id: string, decision: "approved" | "rejected") {
    void op.run({
      title: decision === "approved" ? "Approve request" : "Reject request",
      success:
        decision === "approved"
          ? "Approved. The ledger movement has been applied."
          : "Rejected. Any locked funds have been released.",
      action: async () => {
        await review({ data: { tx_id: id, decision, admin_note: note[id]?.trim() || undefined } });
      },
      onAcknowledge: () => {
        void qc.invalidateQueries({ queryKey: ["admin-transactions"] });
        void qc.invalidateQueries({ queryKey: ["admin-overview"] });
      },
    });
  }

  return (
    <AdminShell title="Money queue" subtitle="Deposits, payouts and every ledger movement on the platform">
      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "gilt" : "outline"} onClick={() => setFilter(f)}>
            {f}
          </Button>
        ))}
      </div>

      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map(({ tx, user }) => (
            <article key={tx.id} className="surface-glass rounded-2xl border p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">
                    {TX_LABEL[tx.type] ?? tx.type} · {formatCents(Number(tx.amount_cents), tx.currency)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {(user as any)?.full_name ?? "Unknown"} · {(user as any)?.account_no ?? "—"} ·{" "}
                    {tx.method_name ?? "internal"} · {new Date(tx.created_at).toLocaleString()}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">{tx.reference}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.16em] ring-1 ${
                    STATUS_TONE[tx.status] ?? "bg-muted text-muted-foreground ring-border"
                  }`}
                >
                  {tx.status}
                </span>
              </div>

              {Object.keys((tx.details as Record<string, string>) ?? {}).length > 0 && (
                <dl className="mt-3 grid gap-1 rounded-xl bg-secondary/40 p-3 text-xs sm:grid-cols-2">
                  {Object.entries((tx.details as Record<string, string>) ?? {}).map(([k, v]) => (
                    <div key={k} className="flex gap-2">
                      <dt className="text-muted-foreground">{k}:</dt>
                      <dd className="truncate">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {tx.status === "pending" && (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Input
                    value={note[tx.id] ?? ""}
                    onChange={(e) => setNote((n) => ({ ...n, [tx.id]: e.target.value }))}
                    placeholder="Internal note (optional)"
                    className="h-10 max-w-sm"
                  />
                  <Button size="sm" variant="gilt" onClick={() => decide(tx.id, "approved")}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => decide(tx.id, "rejected")}>
                    <X className="h-4 w-4" /> Reject
                  </Button>
                </div>
              )}
              {tx.admin_note && <p className="mt-3 text-xs text-muted-foreground">Note: {tx.admin_note}</p>}
            </article>
          ))}
          {rows.length === 0 && (
            <p className="rounded-2xl border py-12 text-center text-sm text-muted-foreground">
              Nothing in this queue.
            </p>
          )}
        </div>
      )}
    </AdminShell>
  );
}