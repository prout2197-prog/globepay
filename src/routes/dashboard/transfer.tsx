import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { ArrowLeftRight } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, toCents } from "@/lib/money";
import { getWalletSummary, transferToAccount } from "@/lib/wallet.functions";

export const Route = createFileRoute("/dashboard/transfer")({
  head: () => ({
    meta: [
      { title: "Wallet Transfer — Global Next Pay" },
      { name: "description", content: "Move funds instantly to another Global Next Pay account." },
      { property: "og:title", content: "Wallet Transfer — Global Next Pay" },
      { property: "og:description", content: "Move funds instantly to another account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <TransferPage />
    </RequireAuth>
  ),
});

function TransferPage() {
  const fetchSummary = useServerFn(getWalletSummary);
  const send = useServerFn(transferToAccount);
  const op = useOperation();
  const qc = useQueryClient();

  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const summary = useQuery({ queryKey: ["wallet-summary"], queryFn: () => fetchSummary() });
  const wallet = summary.data?.wallet;
  const available = (wallet?.balance_cents ?? 0) - (wallet?.locked_cents ?? 0);
  const cents = toCents(amount);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    await op.run({
      title: "Wallet transfer",
      success: "Transfer completed. The recipient has been credited instantly.",
      action: async () => {
        await send({
          data: { account_no: account.trim(), amount_cents: cents, note: note.trim() || undefined },
        });
      },
      onAcknowledge: () => {
        setAccount("");
        setAmount("");
        setNote("");
        void qc.invalidateQueries({ queryKey: ["wallet-summary"] });
        void qc.invalidateQueries({ queryKey: ["my-transactions"] });
      },
    });
  }

  return (
    <DashboardShell title="Wallet Transfer" subtitle="Instant internal transfers between member accounts.">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <motion.form
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={onSubmit}
          className="space-y-6 rounded-3xl border bg-card/70 p-6 sm:p-8"
        >
          <div className="space-y-2">
            <Label htmlFor="account">Recipient account number</Label>
            <Input
              id="account"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder="2600000000"
              className="h-12 font-mono tracking-[0.14em]"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (USD)</Label>
            <Input
              id="amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="250.00"
              className="h-14 font-mono text-xl"
              required
            />
            <p className="text-xs text-muted-foreground">Available {formatCents(available)}</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Reference (optional)</Label>
            <Textarea id="note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <Button
            type="submit"
            variant="gilt"
            size="xl"
            className="w-full shine"
            disabled={cents <= 0 || cents > available}
          >
            <ArrowLeftRight className="h-4 w-4" />
            Proceed
          </Button>
        </motion.form>

        <div className="rounded-3xl border bg-card/70 p-6">
          <p className="text-[0.62rem] uppercase tracking-[0.26em] text-muted-foreground">Your account</p>
          <p className="mt-2 font-mono text-lg tracking-[0.16em]">{summary.data?.profile?.account_no ?? "—"}</p>
          <p className="mt-6 text-[0.62rem] uppercase tracking-[0.26em] text-muted-foreground">Balance</p>
          <p className="mt-2 font-display text-3xl tracking-tight tabular-nums">
            {formatCents(wallet?.balance_cents ?? 0)}
          </p>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Internal transfers settle instantly and appear on both ledgers. A virtual card must be
            activated on your account before funds can move.
          </p>
        </div>
      </div>
    </DashboardShell>
  );
}
