import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { Loader2, Wallet } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { GatewayFields, GatewayInstructions, GatewayPicker } from "@/components/dashboard/GatewayForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { computeFee, formatCents, toCents } from "@/lib/money";
import { createDepositRequest, getWalletSummary, listGateways } from "@/lib/wallet.functions";

export const Route = createFileRoute("/dashboard/deposit")({
  head: () => ({
    meta: [
      { title: "Deposit — Global Next Pay" },
      { name: "description", content: "Fund your wallet through manual payment gateways." },
      { property: "og:title", content: "Deposit — Global Next Pay" },
      { property: "og:description", content: "Fund your wallet through manual payment gateways." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <DepositPage />
    </RequireAuth>
  ),
});

function DepositPage() {
  const fetchGateways = useServerFn(listGateways);
  const fetchSummary = useServerFn(getWalletSummary);
  const submit = useServerFn(createDepositRequest);
  const op = useOperation();
  const qc = useQueryClient();

  const [methodId, setMethodId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});

  const gateways = useQuery({
    queryKey: ["gateways", "deposit"],
    queryFn: () => fetchGateways({ data: { kind: "deposit" as const } }),
  });
  const summary = useQuery({ queryKey: ["wallet-summary"], queryFn: () => fetchSummary() });

  const methods = gateways.data ?? [];
  const method = useMemo(() => methods.find((m) => m.id === methodId) ?? null, [methods, methodId]);
  const cents = toCents(amount);
  const fee = method ? computeFee(cents, Number(method.fee_percent), Number(method.fee_flat_cents)) : 0;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!method) return;
    await op.run({
      title: "Submit deposit",
      success: "Deposit request received. Our settlement team will confirm your payment shortly.",
      action: async () => {
        await submit({ data: { method_id: method.id, amount_cents: cents, details: values } });
      },
      onAcknowledge: () => {
        setAmount("");
        setValues({});
        void qc.invalidateQueries({ queryKey: ["wallet-summary"] });
        void qc.invalidateQueries({ queryKey: ["my-transactions"] });
      },
    });
  }

  return (
    <DashboardShell title="Deposit" subtitle="Fund your wallet through our manual settlement gateways.">
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={onSubmit}
          className="space-y-7 rounded-3xl border bg-card/70 p-6 sm:p-8"
        >
          <div>
            <p className="text-[0.62rem] uppercase tracking-[0.26em] text-gold">Step 1</p>
            <h2 className="mt-2 font-display text-lg tracking-tight">Choose a funding method</h2>
            {gateways.isLoading ? (
              <div className="mt-4 grid h-28 place-items-center">
                <Loader2 className="h-5 w-5 animate-spin text-gold" />
              </div>
            ) : (
              <div className="mt-4">
                <GatewayPicker methods={methods} value={methodId} onChange={setMethodId} />
              </div>
            )}
          </div>

          {method && (
            <>
              <div className="space-y-3">
                <p className="text-[0.62rem] uppercase tracking-[0.26em] text-gold">Step 2</p>
                <Label htmlFor="amount">Amount (USD)</Label>
                <Input
                  id="amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="1,000.00"
                  className="h-14 font-mono text-xl"
                />
                <div className="flex flex-wrap gap-2">
                  {[100, 500, 1000, 5000].map((v) => (
                    <Button key={v} type="button" variant="glass" size="sm" onClick={() => setAmount(String(v))}>
                      ${v.toLocaleString()}
                    </Button>
                  ))}
                </div>
                {cents > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Fee {formatCents(fee)} · credited {formatCents(cents - fee)}
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <p className="text-[0.62rem] uppercase tracking-[0.26em] text-gold">Step 3</p>
                <GatewayFields method={method} values={values} onChange={setValues} />
              </div>

              <Button type="submit" variant="gilt" size="xl" className="w-full shine" disabled={cents <= 0}>
                Submit deposit request
              </Button>
            </>
          )}
        </motion.form>

        <div className="space-y-5">
          <div className="rounded-3xl border bg-card/70 p-6">
            <p className="text-[0.62rem] uppercase tracking-[0.26em] text-muted-foreground">Wallet balance</p>
            <p className="mt-2 font-display text-3xl tracking-tight tabular-nums">
              {formatCents(summary.data?.wallet?.balance_cents ?? 0)}
            </p>
            <p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              <Wallet className="h-3.5 w-3.5 text-gold" />
              Account {summary.data?.profile?.account_no ?? "—"}
            </p>
          </div>
          {method && <GatewayInstructions method={method} />}
        </div>
      </div>
    </DashboardShell>
  );
}
