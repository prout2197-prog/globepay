import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { HandCoins, Loader2 } from "lucide-react";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, toCents } from "@/lib/money";
import {
  createMoneyRequest,
  listMyRequests,
  lookupAccount,
  respondMoneyRequest,
  type Counterparty,
} from "@/lib/requests.functions";

export const Route = createFileRoute("/dashboard/requests")({
  head: () => ({
    meta: [
      { title: "Money Requests — Global Next Pay" },
      { name: "description", content: "Ask another member to send you funds and settle requests in one tap." },
      { property: "og:title", content: "Money Requests — Global Next Pay" },
      { property: "og:description", content: "Ask another member to send you funds and settle requests instantly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <RequestsPage />
    </RequireAuth>
  ),
});

function RequestsPage() {
  const fetchList = useServerFn(listMyRequests);
  const lookup = useServerFn(lookupAccount);
  const create = useServerFn(createMoneyRequest);
  const respond = useServerFn(respondMoneyRequest);
  const op = useOperation();
  const qc = useQueryClient();

  const [term, setTerm] = useState("");
  const [payer, setPayer] = useState<Counterparty | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const query = useQuery({ queryKey: ["my-requests"], queryFn: () => fetchList() });

  function refresh() {
    void qc.invalidateQueries({ queryKey: ["my-requests"] });
    void qc.invalidateQueries({ queryKey: ["wallet-summary"] });
    void qc.invalidateQueries({ queryKey: ["my-transactions"] });
  }

  function findPayer() {
    void op.run({
      title: "Find member",
      success: "Member found. Confirm the amount to send your request.",
      action: async () => lookup({ data: { query: term.trim() } }),
      onAcknowledge: (result) => setPayer(result ?? null),
    });
  }

  function submit() {
    if (!payer) return;
    void op.run({
      title: "Send money request",
      success: "Your request has been delivered to the member.",
      action: async () => {
        await create({
          data: { payer_id: payer.id, amount_cents: toCents(amount), note: note.trim() || undefined },
        });
      },
      onAcknowledge: () => {
        setPayer(null);
        setTerm("");
        setAmount("");
        setNote("");
        refresh();
      },
    });
  }

  function decide(id: string, decision: "approved" | "declined" | "cancelled") {
    void op.run({
      title:
        decision === "approved" ? "Pay request" : decision === "declined" ? "Decline request" : "Cancel request",
      success:
        decision === "approved"
          ? "Paid. Both ledgers have been updated instantly."
          : "The request has been closed.",
      action: async () => {
        await respond({ data: { request_id: id, decision } });
      },
      onAcknowledge: refresh,
    });
  }

  return (
    <DashboardShell title="Money requests" subtitle="Ask another member for funds, or settle what you owe.">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section className="space-y-4 rounded-3xl border bg-card/70 p-6">
          <h2 className="text-sm font-semibold">New request</h2>
          <div className="space-y-2">
            <Label htmlFor="who">Account number or email</Label>
            <div className="flex gap-2">
              <Input id="who" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="2600000000" />
              <Button variant="outline" onClick={findPayer} disabled={term.trim().length < 3}>
                Find
              </Button>
            </div>
            {payer && (
              <p className="text-xs text-muted-foreground">
                Requesting from <span className="text-foreground">{payer.full_name ?? payer.account_no}</span>
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="req-amount">Amount</Label>
            <Input
              id="req-amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="120.00"
              className="h-14 font-mono text-xl"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="req-note">Reason (optional)</Label>
            <Textarea id="req-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <Button
            variant="gilt"
            size="xl"
            className="w-full shine"
            onClick={submit}
            disabled={!payer || toCents(amount) <= 0}
          >
            <HandCoins className="h-4 w-4" />
            Send request
          </Button>
        </section>

        <div className="space-y-6">
          {query.isLoading ? (
            <div className="grid place-items-center py-24">
              <Loader2 className="h-6 w-6 animate-spin text-gold" />
            </div>
          ) : (
            <>
              <RequestList
                title="Awaiting your payment"
                empty="No one has requested money from you."
                rows={query.data?.incoming ?? []}
                actions={(id) => (
                  <>
                    <Button size="sm" variant="gilt" onClick={() => decide(id, "approved")}>
                      Pay
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => decide(id, "declined")}>
                      Decline
                    </Button>
                  </>
                )}
              />
              <RequestList
                title="Requests you sent"
                empty="You have not requested money yet."
                rows={query.data?.outgoing ?? []}
                actions={(id) => (
                  <Button size="sm" variant="outline" onClick={() => decide(id, "cancelled")}>
                    Cancel
                  </Button>
                )}
              />
            </>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}

function RequestList({
  title,
  empty,
  rows,
  actions,
}: {
  title: string;
  empty: string;
  rows: { request: any; other: Counterparty | null }[];
  actions: (id: string) => React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border bg-card/70">
      <h2 className="border-b px-5 py-3.5 text-sm font-semibold">{title}</h2>
      <div className="divide-y">
        {rows.map(({ request, other }) => (
          <div key={request.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {formatCents(Number(request.amount_cents))} · {other?.full_name ?? other?.account_no ?? "Member"}
              </p>
              <p className="text-xs text-muted-foreground">
                {request.note ? `${request.note} · ` : ""}
                {new Date(request.created_at).toLocaleString()} · {request.status}
              </p>
            </div>
            {request.status === "pending" && <div className="flex gap-2">{actions(request.id)}</div>}
          </div>
        ))}
        {rows.length === 0 && <p className="px-5 py-10 text-center text-sm text-muted-foreground">{empty}</p>}
      </div>
    </section>
  );
}