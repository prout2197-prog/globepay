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
import { adminListCardProducts, adminSaveCardProduct, type AdminCardProduct } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/cards")({
  head: () => ({
    meta: [
      { title: "Card Tiers | Global Next Pay Admin" },
      { name: "description", content: "Configure the virtual card tiers, pricing and spending limits." },
      { property: "og:title", content: "Card Tiers | Global Next Pay Admin" },
      { property: "og:description", content: "Configure the virtual card tiers, pricing and spending limits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CardsPage,
});

type Draft = {
  id?: string;
  code: string;
  name: string;
  tier: string;
  scheme: string;
  price: string;
  monthly: string;
  daily_limit: string;
  monthly_limit: string;
  features: string;
  is_active: boolean;
  sort_order: string;
};

const EMPTY: Draft = {
  code: "",
  name: "",
  tier: "standard",
  scheme: "VISA",
  price: "0",
  monthly: "0",
  daily_limit: "1000",
  monthly_limit: "10000",
  features: "",
  is_active: true,
  sort_order: "0",
};

function toDraft(p: AdminCardProduct): Draft {
  return {
    id: p.id,
    code: p.code,
    name: p.name,
    tier: p.tier,
    scheme: p.scheme,
    price: String(Number(p.price_cents) / 100),
    monthly: String(Number(p.monthly_fee_cents) / 100),
    daily_limit: String(Number(p.daily_limit_cents) / 100),
    monthly_limit: String(Number(p.monthly_limit_cents) / 100),
    features: (Array.isArray(p.features) ? (p.features as string[]) : []).join("\n"),
    is_active: p.is_active,
    sort_order: String(p.sort_order),
  };
}

function CardsPage() {
  const list = useServerFn(adminListCardProducts);
  const save = useServerFn(adminSaveCardProduct);
  const op = useOperation();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);

  const query = useQuery({ queryKey: ["admin-card-products"], queryFn: () => list() });

  function submit() {
    if (!draft) return;
    void op.run({
      title: draft.id ? "Update card tier" : "Create card tier",
      success: "The card tier is available to members.",
      action: async () => {
        await save({
          data: {
            id: draft.id,
            code: draft.code.trim(),
            name: draft.name.trim(),
            tier: draft.tier.trim(),
            scheme: draft.scheme.trim(),
            price_cents: toCents(draft.price),
            monthly_fee_cents: toCents(draft.monthly),
            daily_limit_cents: toCents(draft.daily_limit),
            monthly_limit_cents: toCents(draft.monthly_limit),
            features: draft.features.split("\n").map((f) => f.trim()).filter(Boolean),
            is_active: draft.is_active,
            sort_order: Number(draft.sort_order) || 0,
          },
        });
      },
      onAcknowledge: () => {
        setDraft(null);
        void qc.invalidateQueries({ queryKey: ["admin-card-products"] });
      },
    });
  }

  return (
    <AdminShell
      title="Card tiers"
      subtitle="Pricing, limits and perks for every issued virtual card"
      actions={
        <Button variant="gilt" size="sm" onClick={() => setDraft({ ...EMPTY })}>
          <Plus className="h-4 w-4" /> New tier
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
                    {p.tier} · {p.scheme} · {p.is_active ? "active" : "disabled"}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatCents(Number(p.price_cents))} issue · {formatCents(Number(p.monthly_fee_cents))}/mo ·
                    daily {formatCents(Number(p.daily_limit_cents))}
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
            <DialogTitle>{draft?.id ? "Edit card tier" : "New card tier"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
                <Field label="Code" value={draft.code} onChange={(v) => setDraft({ ...draft, code: v })} />
                <Field label="Tier" value={draft.tier} onChange={(v) => setDraft({ ...draft, tier: v })} />
                <Field label="Scheme" value={draft.scheme} onChange={(v) => setDraft({ ...draft, scheme: v })} />
                <Field label="Issue price" value={draft.price} onChange={(v) => setDraft({ ...draft, price: v })} />
                <Field label="Monthly fee" value={draft.monthly} onChange={(v) => setDraft({ ...draft, monthly: v })} />
                <Field
                  label="Daily limit"
                  value={draft.daily_limit}
                  onChange={(v) => setDraft({ ...draft, daily_limit: v })}
                />
                <Field
                  label="Monthly limit"
                  value={draft.monthly_limit}
                  onChange={(v) => setDraft({ ...draft, monthly_limit: v })}
                />
                <Field label="Order" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} />
              </div>
              <div className="space-y-1.5">
                <Label>Perks (one per line)</Label>
                <Textarea
                  rows={5}
                  value={draft.features}
                  onChange={(e) => setDraft({ ...draft, features: e.target.value })}
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border px-4 py-3">
                <Label htmlFor="card-active">Available to members</Label>
                <Switch
                  id="card-active"
                  checked={draft.is_active}
                  onCheckedChange={(v) => setDraft({ ...draft, is_active: v })}
                />
              </div>
              <Button variant="gilt" size="lg" className="w-full" onClick={submit}>
                Save tier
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