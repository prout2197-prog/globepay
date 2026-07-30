import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus, Trash2 } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { formatCents, parseFields, toCents, type GatewayField } from "@/lib/money";
import {
  adminDeleteGateway,
  adminListGateways,
  adminSaveGateway,
  type AdminGateway,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/admin/gateways")({
  head: () => ({
    meta: [
      { title: "Gateway Builder | Global Next Pay Admin" },
      { name: "description", content: "Create and configure manual deposit and payout gateways." },
      { property: "og:title", content: "Gateway Builder | Global Next Pay Admin" },
      { property: "og:description", content: "Create and configure manual deposit and payout gateways." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: GatewaysPage,
});

type Draft = {
  id?: string;
  kind: "deposit" | "withdrawal";
  type: "bank" | "crypto" | "ewallet" | "other";
  code: string;
  name: string;
  description: string;
  instructions: string;
  wallet_address: string;
  qr_image_url: string;
  fields: GatewayField[];
  min: string;
  max: string;
  fee_percent: string;
  fee_flat: string;
  processing_time: string;
  is_active: boolean;
  sort_order: string;
};

const EMPTY: Draft = {
  kind: "deposit",
  type: "bank",
  code: "",
  name: "",
  description: "",
  instructions: "",
  wallet_address: "",
  qr_image_url: "",
  fields: [],
  min: "10",
  max: "100000",
  fee_percent: "0",
  fee_flat: "0",
  processing_time: "",
  is_active: true,
  sort_order: "0",
};

function toDraft(g: AdminGateway): Draft {
  return {
    id: g.id,
    kind: g.kind as Draft["kind"],
    type: g.type as Draft["type"],
    code: g.code,
    name: g.name,
    description: g.description ?? "",
    instructions: g.instructions ?? "",
    wallet_address: g.wallet_address ?? "",
    qr_image_url: g.qr_image_url ?? "",
    fields: parseFields(g.fields),
    min: String(Number(g.min_cents) / 100),
    max: String(Number(g.max_cents) / 100),
    fee_percent: String(g.fee_percent),
    fee_flat: String(Number(g.fee_flat_cents) / 100),
    processing_time: g.processing_time ?? "",
    is_active: g.is_active,
    sort_order: String(g.sort_order),
  };
}

function GatewaysPage() {
  const list = useServerFn(adminListGateways);
  const save = useServerFn(adminSaveGateway);
  const remove = useServerFn(adminDeleteGateway);
  const op = useOperation();
  const qc = useQueryClient();

  const [draft, setDraft] = useState<Draft | null>(null);
  const query = useQuery({ queryKey: ["admin-gateways"], queryFn: () => list() });

  function refresh() {
    void qc.invalidateQueries({ queryKey: ["admin-gateways"] });
  }

  function submit() {
    if (!draft) return;
    void op.run({
      title: draft.id ? "Update gateway" : "Create gateway",
      success: "The gateway is live for members immediately.",
      action: async () => {
        await save({
          data: {
            id: draft.id,
            kind: draft.kind,
            type: draft.type,
            code: draft.code.trim(),
            name: draft.name.trim(),
            description: draft.description.trim() || null,
            instructions: draft.instructions.trim() || null,
            wallet_address: draft.wallet_address.trim() || null,
            qr_image_url: draft.qr_image_url.trim() || null,
            fields: draft.fields.filter((f) => f.key.trim() && f.label.trim()),
            min_cents: toCents(draft.min),
            max_cents: Math.max(1, toCents(draft.max)),
            fee_percent: Number(draft.fee_percent) || 0,
            fee_flat_cents: toCents(draft.fee_flat),
            processing_time: draft.processing_time.trim() || null,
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
      title="Gateway builder"
      subtitle="Manual bank, crypto and e-wallet rails presented to members"
      actions={
        <Button variant="gilt" size="sm" onClick={() => setDraft({ ...EMPTY })}>
          <Plus className="h-4 w-4" /> New gateway
        </Button>
      }
    >
      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {(query.data ?? []).map((g) => (
            <article key={g.id} className="surface-glass rounded-2xl border p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{g.name}</p>
                  <p className="mt-0.5 text-xs uppercase tracking-[0.16em] text-muted-foreground">
                    {g.kind} · {g.type} · {g.is_active ? "active" : "disabled"}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {formatCents(Number(g.min_cents))} – {formatCents(Number(g.max_cents))} · fee{" "}
                    {String(g.fee_percent)}% + {formatCents(Number(g.fee_flat_cents))}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" variant="outline" onClick={() => setDraft(toDraft(g))}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Delete ${g.name}`}
                    onClick={() =>
                      op.run({
                        title: "Delete gateway",
                        success: "The gateway has been removed.",
                        action: async () => {
                          await remove({ data: { id: g.id } });
                        },
                        onAcknowledge: refresh,
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
          {(query.data ?? []).length === 0 && (
            <p className="rounded-2xl border py-12 text-center text-sm text-muted-foreground lg:col-span-2">
              No gateways configured yet.
            </p>
          )}
        </div>
      )}

      <Dialog open={Boolean(draft)} onOpenChange={(open) => !open && setDraft(null)}>
        <DialogContent className="max-h-[88vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit gateway" : "New gateway"}</DialogTitle>
          </DialogHeader>
          {draft && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <Text label="Display name" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
                <Text label="Code" value={draft.code} onChange={(v) => setDraft({ ...draft, code: v })} />
                <Choice
                  label="Direction"
                  value={draft.kind}
                  options={["deposit", "withdrawal"]}
                  onChange={(v) => setDraft({ ...draft, kind: v as Draft["kind"] })}
                />
                <Choice
                  label="Rail type"
                  value={draft.type}
                  options={["bank", "crypto", "ewallet", "other"]}
                  onChange={(v) => setDraft({ ...draft, type: v as Draft["type"] })}
                />
                <Text label="Minimum" value={draft.min} onChange={(v) => setDraft({ ...draft, min: v })} />
                <Text label="Maximum" value={draft.max} onChange={(v) => setDraft({ ...draft, max: v })} />
                <Text label="Fee %" value={draft.fee_percent} onChange={(v) => setDraft({ ...draft, fee_percent: v })} />
                <Text label="Flat fee" value={draft.fee_flat} onChange={(v) => setDraft({ ...draft, fee_flat: v })} />
                <Text
                  label="Processing time"
                  value={draft.processing_time}
                  onChange={(v) => setDraft({ ...draft, processing_time: v })}
                />
                <Text label="Order" value={draft.sort_order} onChange={(v) => setDraft({ ...draft, sort_order: v })} />
              </div>

              {draft.type === "crypto" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <Text
                    label="Wallet address"
                    value={draft.wallet_address}
                    onChange={(v) => setDraft({ ...draft, wallet_address: v })}
                  />
                  <Text
                    label="QR image URL"
                    value={draft.qr_image_url}
                    onChange={(v) => setDraft({ ...draft, qr_image_url: v })}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Description</Label>
                <Textarea
                  rows={2}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Instructions shown to the member</Label>
                <Textarea
                  rows={4}
                  value={draft.instructions}
                  onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
                />
              </div>

              <section className="rounded-2xl border p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Fields the member must complete</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        fields: [...draft.fields, { key: "", label: "", type: "text", required: true }],
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add field
                  </Button>
                </div>
                <div className="mt-3 space-y-2">
                  {draft.fields.map((f, i) => (
                    <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
                      <Input
                        value={f.key}
                        placeholder="key"
                        onChange={(e) => {
                          const next = [...draft.fields];
                          next[i] = { ...f, key: e.target.value };
                          setDraft({ ...draft, fields: next });
                        }}
                      />
                      <Input
                        value={f.label}
                        placeholder="Label"
                        onChange={(e) => {
                          const next = [...draft.fields];
                          next[i] = { ...f, label: e.target.value };
                          setDraft({ ...draft, fields: next });
                        }}
                      />
                      <select
                        value={f.type}
                        onChange={(e) => {
                          const next = [...draft.fields];
                          next[i] = { ...f, type: e.target.value as GatewayField["type"] };
                          setDraft({ ...draft, fields: next });
                        }}
                        className="h-10 rounded-md border bg-background px-2 text-sm"
                      >
                        {["text", "textarea", "number", "date", "select"].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Remove field"
                        onClick={() =>
                          setDraft({ ...draft, fields: draft.fields.filter((_, j) => j !== i) })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {draft.fields.length === 0 && (
                    <p className="text-xs text-muted-foreground">No custom fields — members only enter an amount.</p>
                  )}
                </div>
              </section>

              <div className="flex items-center justify-between rounded-xl border px-4 py-3">
                <Label htmlFor="active">Visible to members</Label>
                <Switch
                  id="active"
                  checked={draft.is_active}
                  onCheckedChange={(v) => setDraft({ ...draft, is_active: v })}
                />
              </div>

              <Button variant="gilt" size="lg" className="w-full" onClick={submit}>
                Save gateway
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}

function Text({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-md border bg-background px-3 text-sm"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  );
}