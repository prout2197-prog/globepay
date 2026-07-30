import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, toCents } from "@/lib/money";
import {
  adminDeleteWheelSegment,
  adminListWheelSegments,
  adminSaveWheelSegment,
  type AdminWheelSegment,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/wheel")({
  head: () => ({
    meta: [
      { title: "Lucky Wheel | Global Next Pay Admin" },
      { name: "description", content: "Configure the prize slices, odds and payouts of the lucky wheel." },
      { property: "og:title", content: "Lucky Wheel | Global Next Pay Admin" },
      { property: "og:description", content: "Configure the prize slices, odds and payouts of the lucky wheel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: WheelAdminPage,
});

type Draft = {
  id?: string;
  label: string;
  prize: string;
  weight: string;
  color: string;
  is_active: boolean;
  sort_order: string;
};

const EMPTY: Draft = { label: "", prize: "0", weight: "10", color: "#0f766e", is_active: true, sort_order: "0" };

function toDraft(s: AdminWheelSegment): Draft {
  return {
    id: s.id,
    label: s.label,
    prize: String(Number(s.prize_cents) / 100),
    weight: String(s.weight),
    color: s.color,
    is_active: s.is_active,
    sort_order: String(s.sort_order),
  };
}

function WheelAdminPage() {
  const list = useServerFn(adminListWheelSegments);
  const save = useServerFn(adminSaveWheelSegment);
  const remove = useServerFn(adminDeleteWheelSegment);
  const op = useOperation();
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft | null>(null);

  const query = useQuery({ queryKey: ["admin-wheel"], queryFn: () => list() });
  const segments = query.data?.segments ?? [];
  const totalWeight = segments.filter((s) => s.is_active).reduce((a, b) => a + b.weight, 0) || 1;

  function refresh() {
    void qc.invalidateQueries({ queryKey: ["admin-wheel"] });
  }

  function submit() {
    if (!draft) return;
    void op.run({
      title: draft.id ? "Update slice" : "Create slice",
      success: "The wheel has been updated.",
      action: async () => {
        await save({
          data: {
            id: draft.id,
            label: draft.label.trim(),
            prize_cents: toCents(draft.prize),
            weight: Number(draft.weight) || 0,
            color: draft.color.trim(),
            is_active: draft.is_active,
            sort_order: Number(draft.sort_order) || 0,
          },
        });
      },
      onAcknowledge: () => {
        setDraft(null);
        refresh();
      },
    });
  }

  return (
    <AdminShell
      title="Lucky wheel"
      subtitle="Prize slices, odds and payouts — draws are decided server-side"
      actions={
        <Button variant="gilt" size="sm" onClick={() => setDraft({ ...EMPTY })}>
          <Plus className="h-4 w-4" /> New slice
        </Button>
      }
    >
      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="surface-glass overflow-hidden rounded-2xl border divide-y">
            {segments.map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="h-4 w-4 shrink-0 rounded-full" style={{ background: s.color }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{s.label}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatCents(Number(s.prize_cents))} · weight {s.weight} ·{" "}
                    {s.is_active ? `${((s.weight / totalWeight) * 100).toFixed(1)}% odds` : "disabled"}
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setDraft(toDraft(s))}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Delete ${s.label}`}
                  onClick={() =>
                    op.run({
                      title: "Delete slice",
                      success: "The slice has been removed from the wheel.",
                      action: async () => {
                        await remove({ data: { id: s.id } });
                      },
                      onAcknowledge: refresh,
                    })
                  }
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {segments.length === 0 && (
              <p className="px-5 py-12 text-center text-sm text-muted-foreground">No slices configured.</p>
            )}
          </div>

          <section className="surface-glass rounded-2xl border">
            <h2 className="border-b px-5 py-3.5 text-sm font-semibold">Recent spins</h2>
            <div className="divide-y">
              {(query.data?.recentSpins ?? []).map((s: any) => (
                <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <span className="truncate text-muted-foreground">
                    {s.label} · {new Date(s.created_at).toLocaleString()}
                  </span>
                  <span className="tabular-nums">{formatCents(Number(s.prize_cents))}</span>
                </div>
              ))}
              {(query.data?.recentSpins ?? []).length === 0 && (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">No spins yet.</p>
              )}
            </div>
          </section>
        </div>
      )}

      <Dialog open={Boolean(draft)} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit slice" : "New slice"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Label" value={draft.label} onChange={(v) => setDraft({ ...draft, label: v })} />
                <Field label="Prize amount" value={draft.prize} onChange={(v) => setDraft({ ...draft, prize: v })} />
                <Field label="Weight" value={draft.weight} onChange={(v) => setDraft({ ...draft, weight: v })} />
                <Field label="Colour (hex)" value={draft.color} onChange={(v) => setDraft({ ...draft, color: v })} />
                <Field label="Order" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} />
              </div>
              <div className="flex items-center justify-between rounded-xl border px-4 py-3">
                <Label htmlFor="seg-active">On the wheel</Label>
                <Switch
                  id="seg-active"
                  checked={draft.is_active}
                  onCheckedChange={(v) => setDraft({ ...draft, is_active: v })}
                />
              </div>
              <Button variant="gilt" size="lg" className="w-full" onClick={submit}>
                Save slice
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