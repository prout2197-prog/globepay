import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, toCents } from "@/lib/money";
import { adminListMiningPlans, adminSaveMiningPlan, type AdminMiningPlan } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/mining")({
  head: () => ({
    meta: [
      { title: "Mining Plans | Global Next Pay Admin" },
      { name: "description", content: "Configure mining contract pricing, daily yield and duration." },
      { property: "og:title", content: "Mining Plans | Global Next Pay Admin" },
      { property: "og:description", content: "Configure mining contract pricing, daily yield and duration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MiningPage,
});

type Draft = {
  id?: string;
  code: string;
  name: string;
  price: string;
  daily: string;
  hash_rate: string;
  duration: string;
  features: string;
  is_active: boolean;
  sort_order: string;
};

const EMPTY: Draft = {
  code: "",
  name: "",
  price: "100",
  daily: "2",
  hash_rate: "",
  duration: "30",
  features: "",
  is_active: true,
  sort_order: "0",
};

function toDraft(p: AdminMiningPlan): Draft {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    price: String(Number(p.price_cents) / 100),
    daily: String(Number(p.daily_return_cents) / 100),
    hash_rate: p.hash_rate,
    duration: String(p.duration_days),
    features: (Array.isArray(p.features) ? (p.features as string[]) : []).join("\n"),
    is_active: p.is_active,
    sort_order: String(p.sort_order),
  };
}

function MiningPage() {
  const list = useServerFn(adminListMiningPlans);
  const save = useServerFn(adminSaveMiningPlan);
  const op = useOperation();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);

  const query = useQuery({ queryKey: ["admin-mining-plans"], queryFn: () => list() });

  function submit() {
    if (!draft) return;
    void op.run({
      title: draft.id ? "Update plan" : "Create plan",
      success: "The mining plan is available to members.",
      action: async () => {
        await save({
          data: {
            id: draft.id,
            code: draft.code.trim(),
            name: draft.name.trim(),
            price_cents: toCents(draft.price),
            daily_return_cents: toCents(draft.daily),
            hash_rate: draft.hash_rate.trim(),
            duration_days: Number(draft.duration) || 30,
            features: draft.features.split("\n").map((f) => f.trim()).filter(Boolean),
            is_active: draft.is_active,
            sort_order: Number(draft.sort_order) || 0,
          },
        });
      },
      onAcknowledge: () => {
        setDraft(null);
        void qc.invalidateQueries({ queryKey: ["admin-mining-plans"] });
      },
    });
  }

  return (
    <AdminShell
      title="Mining plans"
      subtitle="Contract pricing, daily yield and duration"
      actions={
        <Button variant="gilt" size="sm" onClick={() => setDraft({ ...EMPTY })}>
          <Plus className="h-4 w-4" /> New plan
        </Button>
      }
    >
      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {(query.data ?? []).map((p) => (
            <article key={p.id} className="surface-glass rounded-2xl border p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{p.name}</p>
                  <p className="mt-0.5 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {p.hash_rate || "—"} · {p.duration_days} days · {p.is_active ? "active" : "disabled"}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatCents(Number(p.price_cents))} · {formatCents(Number(p.daily_return_cents))} per day
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setDraft(toDraft(p))}>
                  Edit
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Dialog open={Boolean(draft)} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-h-[88vh] max-w-xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit plan" : "New plan"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
                <Field label="Code" value={draft.code} onChange={(v) => setDraft({ ...draft, code: v })} />
                <Field label="Price" value={draft.price} onChange={(v) => setDraft({ ...draft, price: v })} />
                <Field label="Daily return" value={draft.daily} onChange={(v) => setDraft({ ...draft, daily: v })} />
                <Field label="Hash rate" value={draft.hash_rate} onChange={(v) => setDraft({ ...draft, hash_rate: v })} />
                <Field label="Duration (days)" value={draft.duration} onChange={(v) => setDraft({ ...draft, duration: v })} />
                <Field label="Order" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} />
              </div>
              <div className="space-y-1.5">
                <Label>Highlights (one per line)</Label>
                <Textarea
                  rows={5}
                  value={draft.features}
                  onChange={(e) => setDraft({ ...draft, features: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border px-4 py-3">
                <Label htmlFor="plan-active">Available to members</Label>
                <Switch
                  id="plan-active"
                  checked={draft.is_active}
                  onCheckedChange={(v) => setDraft({ ...draft, is_active: v })}
                />
              </div>
              <Button variant="gilt" size="lg" className="w-full" onClick={submit}>
                Save plan
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}