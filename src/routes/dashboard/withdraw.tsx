import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { AlertTriangle, Loader2 } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { GatewayFields, GatewayInstructions, GatewayPicker } from "@/components/dashboard/GatewayForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { computeFee, formatCents, toCents } from "@/lib/money";
import { createWithdrawalRequest, getWalletSummary, listGateways } from "@/lib/wallet.functions";

export const Route = createFileRoute("/dashboard/withdraw")({
  head: () => ({
    meta: [
      { title: "Withdraw — Global Next Pay" },
      { name: "description", content: "Request payouts to bank, crypto or e-wallet methods." },
      { property: "og:title", content: "Withdraw — Global Next Pay" },
      { property: "og:description", content: "Request payouts to bank, crypto or e-wallet methods." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <WithdrawPage />
    </RequireAuth>
  ),
});

function WithdrawPage() {
  const fetchGateways = useServerFn(listGateways);
  const fetchSummary = useServerFn(getWalletSummary);
  const submit = useServerFn(createWithdrawalRequest);
  const op = useOperation();
  const qc = useQueryClient();

  const [methodId, setMethodId] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});

  const gateways = useQuery({
    queryKey: ["gateways", "withdrawal"],
    queryFn: () => fetchGateways({ data: { kind: "withdrawal" as const } }),
  });
  const summary = useQuery({ queryKey: ["wallet-summary"], queryFn: () => fetchSummary() });

  const methods = gateways.data ?? [];
  const method = useMemo(() => methods.find((m) => m.id === methodId) ?? null, [methods, methodId]);
  const cents = toCents(amount);
  const fee = method ? computeFee(cents, Number(method.fee_percent), Number(method.fee_flat_cents)) : 0;

  const wallet = summary.data?.wallet;
  const available = (wallet?.balance_cents ?? 0) - (wallet?.locked_cents ?? 0);
  const kycOk = summary.data?.profile?.kyc_status === "approved";
  const cardOk = Boolean(summary.data?.profile?.card_activated);
  const blocked = !kycOk || !cardOk;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!method) return;
    await op.run({
      title: "Request payout",
      success: "Payout request submitted. Funds are held pending compliance review.",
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
    <DashboardShell title="Withdraw" subtitle="Request a payout to bank, crypto or e-wallet rails.">
      {blocked && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/8 p-5">
          <AlertTriangle className="mt-0.5 h-4 w-4 text-amber-400" />
          <div className="text-sm leading-relaxed text-muted-foreground">
            Payouts unlock once your identity is verified and a virtual card is activated.
            {!kycOk && " Verification is still outstanding."}
            {!cardOk && " No activated card on file."}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={onSubmit}
          className="space-y-7 rounded-3xl border bg-card/70 p-6 sm:p-8"
        >
          <div>
            <p className="text-[0.62rem] uppercase tracking-[0.26em] text-gold">Step 1</p>
            <h2 className="mt-2 font-display text-lg tracking-tight">Select payout method</h2>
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
                  placeholder="500.00"
                  className="h-14 font-mono text-xl"
                />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Available {formatCents(available)}</span>
                  <button
                    type="button"
                    className="text-gold underline-offset-4 hover:underline"
                    onClick={() => setAmount((available / 100).toFixed(2))}
                  >
                    Use max
                  </button>
                </div>
                {cents > 0 && (
                  <p className="text-xs text-muted-foreground">
                    Fee {formatCents(fee)} · you receive {formatCents(cents - fee)}
                  </p>
                )}
              </div>

              <div className="space-y-4">
                <p className="text-[0.62rem] uppercase tracking-[0.26em] text-gold">Step 3</p>
                <GatewayFields method={method} values={values} onChange={setValues} />
              </div>

              <Button
                type="submit"
                variant="gilt"
                size="xl"
                className="w-full shine"
                disabled={cents <= 0 || blocked}
              >
                Request payout
              </Button>
            </>
          )}
        </motion.form>

        <div className="space-y-5">
          <div className="rounded-3xl border bg-card/70 p-6">
            <p className="text-[0.62rem] uppercase tracking-[0.26em] text-muted-foreground">Available balance</p>
            <p className="mt-2 font-display text-3xl tracking-tight tabular-nums">{formatCents(available)}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Held in review: {formatCents(wallet?.locked_cents ?? 0)}
            </p>
          </div>
          {method && <GatewayInstructions method={method} />}
        </div>
      </div>
    </DashboardShell>
  );
}
