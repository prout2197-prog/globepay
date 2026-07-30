import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { Check, Cpu, Loader2, TrendingUp } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { Button } from "@/components/ui/button";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents } from "@/lib/money";
import { listMiningPlans, listMySubscriptions, purchaseMiningPlan } from "@/lib/mining.functions";
import { getWalletSummary } from "@/lib/wallet.functions";

export const Route = createFileRoute("/dashboard/mining")({
  head: () => ({
    meta: [
      { title: "Mining — Global Next Pay" },
      { name: "description", content: "Choose a mining plan and track daily returns." },
      { property: "og:title", content: "Mining — Global Next Pay" },
      { property: "og:description", content: "Choose a mining plan and track daily returns." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <MiningPage />
    </RequireAuth>
  ),
});

function MiningPage() {
  const fetchPlans = useServerFn(listMiningPlans);
  const fetchSubs = useServerFn(listMySubscriptions);
  const fetchSummary = useServerFn(getWalletSummary);
  const buy = useServerFn(purchaseMiningPlan);
  const op = useOperation();
  const qc = useQueryClient();

  const plans = useQuery({ queryKey: ["mining-plans"], queryFn: () => fetchPlans() });
  const subs = useQuery({ queryKey: ["mining-subs"], queryFn: () => fetchSubs() });
  const summary = useQuery({ queryKey: ["wallet-summary"], queryFn: () => fetchSummary() });

  const available =
    (summary.data?.wallet?.balance_cents ?? 0) - (summary.data?.wallet?.locked_cents ?? 0);

  async function onBuy(code: string, name: string) {
    await op.run({
      title: `Activate ${name}`,
      success: "Mining package activated. Daily returns begin on the next settlement cycle.",
      action: async () => {
        await buy({ data: { plan_code: code } });
      },
      onAcknowledge: () => {
        void qc.invalidateQueries({ queryKey: ["mining-subs"] });
        void qc.invalidateQueries({ queryKey: ["wallet-summary"] });
      },
    });
  }

  return (
    <DashboardShell title="BTC Mining" subtitle="Allocate hash power and earn scheduled daily returns.">
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Available balance", value: formatCents(available) },
          {
            label: "Active packages",
            value: String((subs.data ?? []).filter((s) => s.status === "active").length),
          },
          {
            label: "Lifetime mined",
            value: formatCents((subs.data ?? []).reduce((a, s) => a + (s.earned_cents ?? 0), 0)),
          },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card/70 p-5">
            <p className="text-[0.6rem] uppercase tracking-[0.24em] text-muted-foreground">{s.label}</p>
            <p className="mt-2 font-display text-2xl tracking-tight tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {plans.isLoading ? (
        <div className="grid h-56 place-items-center rounded-3xl border bg-card/60">
          <Loader2 className="h-5 w-5 animate-spin text-gold" />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {(plans.data ?? []).map((p, i) => {
            const roi = p.price_cents ? ((p.daily_return_cents * 30) / p.price_cents) * 100 : 0;
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -6 }}
                className="relative overflow-hidden rounded-3xl border bg-card/70 p-7"
              >
                <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gold/10 blur-3xl" />
                <p className="text-[0.6rem] uppercase tracking-[0.28em] text-gold">{p.hash_rate}</p>
                <h3 className="mt-3 font-display text-xl tracking-tight">{p.name}</h3>
                <p className="mt-4 font-display text-3xl tracking-tight tabular-nums">
                  {formatCents(p.price_cents)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {p.duration_days}-day contract · {roi.toFixed(0)}% projected return
                </p>

                <div className="mt-5 flex items-center gap-2 rounded-xl border bg-secondary/50 px-4 py-3">
                  <TrendingUp className="h-4 w-4 text-gold" />
                  <span className="text-sm">
                    {formatCents(p.daily_return_cents)} <span className="text-muted-foreground">/ day</span>
                  </span>
                </div>

                <ul className="mt-5 space-y-2">
                  {(Array.isArray(p.features) ? (p.features as unknown[]) : []).map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                      {String(f)}
                    </li>
                  ))}
                </ul>

                <Button
                  variant="gilt"
                  size="lg"
                  className="mt-6 w-full shine"
                  onClick={() => onBuy(p.code, p.name)}
                  disabled={available < p.price_cents}
                >
                  {available < p.price_cents ? "Insufficient balance" : "Activate package"}
                </Button>
              </motion.div>
            );
          })}
        </div>
      )}

      <h2 className="mt-10 font-display text-lg tracking-tight">Your contracts</h2>
      <div className="mt-4 overflow-hidden rounded-3xl border bg-card/60">
        {(subs.data ?? []).length === 0 ? (
          <div className="p-12 text-center">
            <Cpu className="mx-auto h-7 w-7 text-muted-foreground" />
            <p className="mt-4 text-sm text-muted-foreground">No mining contracts yet.</p>
          </div>
        ) : (
          <div className="divide-y">
            {(subs.data ?? []).map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <div>
                  <p className="font-display text-sm tracking-tight">
                    {(s as { plan?: { name?: string } }).plan?.name ?? "Mining package"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Started {new Date(s.started_at).toLocaleDateString()} · ends{" "}
                    {new Date(s.ends_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm tabular-nums text-emerald-400">
                    +{formatCents(s.earned_cents)}
                  </p>
                  <p className="text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">{s.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
