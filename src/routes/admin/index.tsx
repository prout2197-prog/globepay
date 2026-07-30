import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Loader2 } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminOverview } from "@/lib/admin.functions";
import { formatCents } from "@/lib/money";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Admin Console | Global Next Pay" },
      { name: "description", content: "Operations console for payments, verification and platform configuration." },
      { property: "og:title", content: "Admin Console | Global Next Pay" },
      { property: "og:description", content: "Operations console for payments, verification and platform configuration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminHome,
});

function AdminHome() {
  const { data, isLoading } = useQuery({ queryKey: ["admin-overview"], queryFn: () => getAdminOverview() });

  const stats = [
    { label: "Customers", value: data ? String(data.users) : "—" },
    { label: "Pending KYC", value: data ? String(data.pendingKyc) : "—" },
    { label: "Pending requests", value: data ? String(data.pendingTx) : "—" },
    { label: "Issued cards", value: data ? String(data.cards) : "—" },
    { label: "Active mining", value: data ? String(data.activeMiners) : "—" },
    { label: "Custody balance", value: data ? formatCents(data.totalBalanceCents) : "—" },
    { label: "Locked funds", value: data ? formatCents(data.lockedCents) : "—" },
  ];

  return (
    <AdminShell title="Operations console" subtitle="Live platform posture across money, identity and issuing">
      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="surface-glass rounded-2xl border p-5"
              >
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{s.label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{s.value}</p>
              </motion.div>
            ))}
          </div>

          <section className="surface-glass rounded-2xl border">
            <header className="border-b px-5 py-4">
              <h2 className="text-sm font-semibold tracking-tight">Latest activity</h2>
            </header>
            <div className="divide-y">
              {(data?.recent ?? []).map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{tx.reference}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {tx.type} · {tx.method_name ?? "internal"} · {new Date(tx.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{formatCents(Number(tx.amount_cents), tx.currency)}</p>
                    <p className="text-xs text-muted-foreground">{tx.status}</p>
                  </div>
                </div>
              ))}
              {(data?.recent ?? []).length === 0 && (
                <p className="px-5 py-8 text-center text-sm text-muted-foreground">No activity yet.</p>
              )}
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
