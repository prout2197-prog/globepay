import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import {
  ArrowLeftRight,
  BadgeCheck,
  CreditCard,
  Loader2,
  ShieldCheck,
  Wallet,
} from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { VirtualCard } from "@/components/cards/VirtualCard";
import { Button } from "@/components/ui/button";
import { getMyProfile } from "@/lib/profile.functions";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard/")({
  head: () => ({
    meta: [
      { title: "Dashboard — Global Next Pay" },
      {
        name: "description",
        content: "Balances, virtual cards, transfers and verification status at a glance.",
      },
      { property: "og:title", content: "Dashboard — Global Next Pay" },
      {
        property: "og:description",
        content: "Balances, virtual cards, transfers and verification status at a glance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Overview />
    </RequireAuth>
  ),
});

const QUICK = [
  { to: "/dashboard/deposit", label: "Deposit", icon: Wallet },
  { to: "/dashboard/withdraw", label: "Withdraw", icon: ArrowLeftRight },
  { to: "/dashboard/cards", label: "Cards", icon: CreditCard },
  { to: "/dashboard/kyc", label: "Verify", icon: BadgeCheck },
] as const;

function Overview() {
  const fetchProfile = useServerFn(getMyProfile);
  const op = useOperation();
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["my-profile"],
    queryFn: () => fetchProfile(),
  });

  if (isLoading) {
    return (
      <DashboardShell title="Overview">
        <div className="grid h-64 place-items-center">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      </DashboardShell>
    );
  }

  if (isError) {
    return (
      <DashboardShell title="Overview">
        <div className="rounded-2xl border bg-card p-8 text-center">
          <p className="text-sm text-muted-foreground">
            {(error as Error)?.message ?? "We couldn't load your account."}
          </p>
          <Button
            variant="gilt"
            size="lg"
            className="mt-6"
            onClick={() =>
              op.run({
                title: "Reload account",
                success: "Your account data is up to date.",
                action: async () => {
                  const result = await refetch();
                  if (result.error) throw result.error;
                },
              })
            }
          >
            Retry
          </Button>
        </div>
      </DashboardShell>
    );
  }

  const holder = data?.full_name ?? "Account holder";
  const kyc = data?.kyc_status ?? "pending";
  const activated = Boolean(data?.card_activated);

  const steps = [
    { label: "Profile completed", done: Boolean(data?.onboarding_completed) },
    { label: "Identity verified", done: kyc === "approved" },
    { label: "Card activated", done: activated },
  ];

  return (
    <DashboardShell title={`Welcome, ${holder.split(" ")[0]}`} subtitle={`Account ${data?.account_no ?? "—"}`}>
      <div className="grid gap-6 lg:grid-cols-3">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="surface-glass rounded-3xl border p-7 lg:col-span-2"
        >
          <p className="text-[0.68rem] uppercase tracking-[0.28em] text-muted-foreground">
            Available balance
          </p>
          <p className="mt-3 font-mono text-[clamp(2.2rem,5vw,3.2rem)] leading-none text-gilt">
            $0.00
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {activated
              ? "Your card is active. Deposits and withdrawals are enabled."
              : "Activate a virtual card to enable deposits and withdrawals."}
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUICK.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group rounded-2xl border bg-card/60 p-4 text-center transition-colors hover:border-gold/40"
              >
                <item.icon className="mx-auto h-5 w-5 text-gold" />
                <span className="mt-2 block text-xs text-muted-foreground group-hover:text-foreground">
                  {item.label}
                </span>
              </Link>
            ))}
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl border bg-card p-7"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-gold" />
            <h2 className="text-sm font-semibold tracking-tight">Account readiness</h2>
          </div>
          <ul className="mt-5 space-y-3">
            {steps.map((step) => (
              <li key={step.label} className="flex items-center gap-3 text-sm">
                <span
                  className={cn(
                    "grid h-6 w-6 place-items-center rounded-full text-[0.65rem] ring-1",
                    step.done
                      ? "bg-gold/12 text-gold ring-gold/30"
                      : "bg-secondary text-muted-foreground ring-border",
                  )}
                >
                  {step.done ? "✓" : "•"}
                </span>
                <span className={step.done ? "text-foreground" : "text-muted-foreground"}>
                  {step.label}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-xs uppercase tracking-[0.22em] text-muted-foreground">
            KYC status: <span className="text-gold">{kyc}</span>
          </p>
          <Button asChild variant="glass" size="lg" className="mt-6 w-full">
            <Link to="/dashboard/kyc">Manage verification</Link>
          </Button>
        </motion.section>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="mt-6 grid items-center gap-8 rounded-3xl border bg-card p-7 lg:grid-cols-2"
      >
        <div>
          <h2 className="text-lg tracking-tight">Your virtual card</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Every account is issued a uniquely styled card. Activate it to unlock spending, deposits
            and payouts across the network.
          </p>
          <Button asChild variant="gilt" size="lg" className="mt-6 shine">
            <Link to="/dashboard/cards">{activated ? "Manage card" : "Activate card"}</Link>
          </Button>
        </div>
        <VirtualCard holder={holder.toUpperCase()} tier="elite" />
      </motion.section>
    </DashboardShell>
  );
}
