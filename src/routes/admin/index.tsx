import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Loader2, ArrowRight, Wallet, ShieldCheck, Banknote, Sparkles } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const stats = [
    { label: "Customers", value: data ? String(data.users) : "—", desc: "Registered accounts" },
    { label: "Pending KYC", value: data ? String(data.pendingKyc) : "—", desc: "Identity verifications", link: "/admin/kyc" },
    { label: "Pending requests", value: data ? String(data.pendingTx) : "—", desc: "Awaiting approval", link: "/admin/transactions" },
    { label: "Issued cards", value: data ? String(data.cards) : "—", desc: "Active virtual tiers" },
  ];

  // Prepare chart data comparing available vs locked custody balances
  const availableCents = data ? Math.max(0, data.totalBalanceCents - data.lockedCents) : 0;
  const lockedCents = data ? data.lockedCents : 0;

  const chartData = [
    { name: "Available Pool", value: availableCents / 100, color: "#10b981" },
    { name: "Locked Pool", value: lockedCents / 100, color: "#eab308" },
  ];

  const totalPool = (availableCents + lockedCents) / 100;

  return (
    <AdminShell title="Operations console" subtitle="Live platform posture across money, identity and issuing">
      {isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* Stats Grid */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="surface-glass relative overflow-hidden rounded-2xl border p-5 group hover:border-gold/30 transition-all duration-300"
              >
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{s.label}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">{s.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{s.desc}</p>
                {s.link && (
                  <Link 
                    to={s.link} 
                    className="absolute bottom-3 right-3 p-1.5 rounded-lg bg-secondary/50 text-muted-foreground hover:text-gold hover:bg-gold/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    aria-label={`Go to ${s.label}`}
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </motion.div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Custody Breakdown Chart */}
            <section className="surface-glass rounded-2xl border p-5 lg:col-span-5 flex flex-col justify-between">
              <div>
                <h2 className="text-sm font-semibold tracking-tight text-foreground">Custody distribution</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Asset allocation of member pools</p>
              </div>

              <div className="h-[200px] w-full mt-4 flex items-center justify-center relative">
                {mounted ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip 
                        formatter={(value) => [`$${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2 })}`, "Amount"]}
                        contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "12px", fontSize: "12px" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full bg-secondary/20 animate-pulse rounded-full" />
                )}
                {/* Total balance text overlay */}
                <div className="absolute flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground font-medium">Total Pool</span>
                  <span className="text-base font-bold text-foreground mt-0.5 tabular-nums">
                    {formatCents(availableCents + lockedCents)}
                  </span>
                </div>
              </div>

              <div className="mt-4 space-y-2 border-t pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded bg-[#10b981]" />
                    <span className="text-muted-foreground">Available funds</span>
                  </div>
                  <span className="font-semibold text-foreground tabular-nums">{formatCents(availableCents)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded bg-[#eab308]" />
                    <span className="text-muted-foreground">Locked withdrawals</span>
                  </div>
                  <span className="font-semibold text-foreground tabular-nums">{formatCents(lockedCents)}</span>
                </div>
              </div>
            </section>

            {/* Latest Activity Feed */}
            <section className="surface-glass rounded-2xl border lg:col-span-7">
              <header className="border-b px-5 py-4 flex justify-between items-center">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-foreground">Latest activity</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">Real-time ledger updates</p>
                </div>
                <Link 
                  to="/admin/transactions" 
                  className="text-xs font-semibold text-gold hover:underline flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded px-1.5 py-0.5"
                >
                  View queue <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </header>
              <div className="divide-y max-h-[340px] overflow-y-auto">
                {(data?.recent ?? []).map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm hover:bg-secondary/20 transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-foreground font-semibold truncate max-w-[150px] sm:max-w-none">{tx.reference}</span>
                        <span className={`text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full font-medium ${
                          tx.status === "approved" || tx.status === "completed" ? "bg-emerald-500/12 text-emerald-400 border border-emerald-500/20" :
                          tx.status === "pending" ? "bg-amber-500/12 text-amber-400 border border-amber-500/20" :
                          "bg-destructive/12 text-destructive border border-destructive/20"
                        }`}>
                          {tx.status}
                        </span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground mt-0.5">
                        {tx.type} · {tx.method_name ?? "system"} · {new Date(tx.created_at).toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-semibold text-foreground tabular-nums">
                        {formatCents(Number(tx.amount_cents), tx.currency)}
                      </p>
                    </div>
                  </div>
                ))}
                {(data?.recent ?? []).length === 0 && (
                  <p className="px-5 py-12 text-center text-sm text-muted-foreground">No recent movements on the platform.</p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
