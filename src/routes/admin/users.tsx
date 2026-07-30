import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, ShieldCheck } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, toCents, STATUS_TONE } from "@/lib/money";
import {
  adminAdjustWallet,
  adminGetUser,
  adminListUsers,
  adminSetRole,
  adminUpdateProfile,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/users")({
  head: () => ({
    meta: [
      { title: "User Management | Global Next Pay Admin" },
      { name: "description", content: "Search members, review balances and grant platform roles." },
      { property: "og:title", content: "User Management | Global Next Pay Admin" },
      { property: "og:description", content: "Search members, review balances and grant platform roles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UsersPage,
});

function UsersPage() {
  const list = useServerFn(adminListUsers);
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const query = useQuery({ queryKey: ["admin-users"], queryFn: () => list() });

  const rows = useMemo(() => {
    const all = query.data ?? [];
    const t = term.trim().toLowerCase();
    if (!t) return all;
    return all.filter((r) =>
      [r.profile.full_name, r.profile.email, r.profile.account_no]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(t)),
    );
  }, [query.data, term]);

  return (
    <AdminShell title="User management" subtitle="Every member, their wallet posture and platform roles">
      <div className="mb-5 flex items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search name, email or account number"
            className="h-11 pl-9"
          />
        </div>
        <p className="text-xs text-muted-foreground">{rows.length} members</p>
      </div>

      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="surface-glass overflow-hidden rounded-2xl border">
          <div className="divide-y">
            {rows.map((row) => (
              <button
                key={row.profile.id}
                onClick={() => setSelected(row.profile.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-secondary/50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {row.profile.full_name ?? "Unnamed member"}
                    {row.roles.includes("admin") && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-gold/12 px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.18em] text-gold ring-1 ring-gold/25">
                        <ShieldCheck className="h-3 w-3" /> admin
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {row.profile.email} · {row.profile.account_no} · {row.cards} card(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium tabular-nums">
                    {formatCents(Number(row.wallet?.balance_cents ?? 0))}
                  </p>
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.16em] ring-1 ${
                      STATUS_TONE[row.profile.kyc_status] ?? "bg-muted text-muted-foreground ring-border"
                    }`}
                  >
                    {row.profile.kyc_status.replace("_", " ")}
                  </span>
                </div>
              </button>
            ))}
            {rows.length === 0 && (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No members match that search.</p>
            )}
          </div>
        </div>
      )}

      <UserDetail userId={selected} onClose={() => setSelected(null)} />
    </AdminShell>
  );
}

function UserDetail({ userId, onClose }: { userId: string | null; onClose: () => void }) {
  const fetchUser = useServerFn(adminGetUser);
  const adjust = useServerFn(adminAdjustWallet);
  const setRole = useServerFn(adminSetRole);
  const updateProfile = useServerFn(adminUpdateProfile);
  const op = useOperation();
  const qc = useQueryClient();

  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const detail = useQuery({
    queryKey: ["admin-user", userId],
    queryFn: () => fetchUser({ data: { user_id: userId! } }),
    enabled: Boolean(userId),
  });

  function refresh() {
    void qc.invalidateQueries({ queryKey: ["admin-users"] });
    void qc.invalidateQueries({ queryKey: ["admin-user", userId] });
  }

  async function applyAdjustment(sign: 1 | -1) {
    const cents = toCents(amount) * sign;
    if (!cents) return;
    await op.run({
      title: sign > 0 ? "Credit wallet" : "Debit wallet",
      success: "The wallet balance has been updated and an audit entry recorded.",
      action: async () => {
        await adjust({ data: { user_id: userId!, amount_cents: cents, reason: reason.trim() || undefined } });
      },
      onAcknowledge: () => {
        setAmount("");
        setReason("");
        refresh();
      },
    });
  }

  const profile = detail.data?.profile;
  const isAdmin = (detail.data?.roles ?? []).includes("admin");

  return (
    <Dialog open={Boolean(userId)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{profile?.full_name ?? "Member"}</DialogTitle>
        </DialogHeader>

        {detail.isLoading || !profile ? (
          <div className="grid place-items-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-gold" />
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <Stat label="Balance" value={formatCents(Number(detail.data?.wallet?.balance_cents ?? 0))} />
              <Stat label="Locked" value={formatCents(Number(detail.data?.wallet?.locked_cents ?? 0))} />
              <Stat label="Account" value={profile.account_no} />
            </div>

            <section className="rounded-2xl border p-4">
              <h3 className="text-sm font-semibold">Balance adjustment</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="adj-amount">Amount</Label>
                  <Input id="adj-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100.00" />
                  {amount && (isNaN(Number(amount)) || Number(amount) <= 0) && (
                    <p className="text-[11px] text-destructive">Please enter a valid positive amount.</p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="adj-reason">Reason</Label>
                  <Input id="adj-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Goodwill credit" />
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Button 
                  variant="gilt" 
                  onClick={() => applyAdjustment(1)} 
                  disabled={!amount || isNaN(Number(amount)) || Number(amount) <= 0}
                >
                  Credit
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => applyAdjustment(-1)} 
                  disabled={!amount || isNaN(Number(amount)) || Number(amount) <= 0}
                >
                  Debit
                </Button>
              </div>
            </section>

            <section className="rounded-2xl border p-4">
              <h3 className="text-sm font-semibold">Access &amp; status</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    op.run({
                      title: isAdmin ? "Revoke administrator" : "Grant administrator",
                      success: "Role updated.",
                      action: async () => {
                        await setRole({ data: { user_id: userId!, role: "admin", grant: !isAdmin } });
                      },
                      onAcknowledge: refresh,
                    })
                  }
                >
                  {isAdmin ? "Revoke admin" : "Grant admin"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() =>
                    op.run({
                      title: profile.card_activated ? "Deactivate card access" : "Activate card access",
                      success: "Card access updated.",
                      action: async () => {
                        await updateProfile({ data: { user_id: userId!, card_activated: !profile.card_activated } });
                      },
                      onAcknowledge: refresh,
                    })
                  }
                >
                  {profile.card_activated ? "Disable card access" : "Enable card access"}
                </Button>
                {profile.kyc_status !== "approved" && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      op.run({
                        title: "Approve verification",
                        success: "Verification marked as approved.",
                        action: async () => {
                          await updateProfile({ data: { user_id: userId!, kyc_status: "approved" } });
                        },
                        onAcknowledge: refresh,
                      })
                    }
                  >
                    Mark verified
                  </Button>
                )}
              </div>
            </section>

            <section className="rounded-2xl border">
              <h3 className="border-b px-4 py-3 text-sm font-semibold">Recent transactions</h3>
              <div className="divide-y">
                {(detail.data?.transactions ?? []).slice(0, 12).map((tx: any) => (
                  <div key={tx.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                    <span className="truncate text-muted-foreground">
                      {tx.type} · {new Date(tx.created_at).toLocaleDateString()}
                    </span>
                    <span className="tabular-nums">{formatCents(Number(tx.amount_cents))}</span>
                  </div>
                ))}
                {(detail.data?.transactions ?? []).length === 0 && (
                  <p className="px-4 py-6 text-center text-sm text-muted-foreground">No transactions yet.</p>
                )}
              </div>
            </section>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border px-4 py-3">
      <p className="text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
      <p className="mt-1 text-sm font-medium tabular-nums">{value}</p>
    </div>
  );
}