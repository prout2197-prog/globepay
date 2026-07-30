import { useMemo, useState } from "react";
import { Copy, QrCode } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { formatCents, parseFields, type GatewayField } from "@/lib/money";
import type { PaymentMethod } from "@/lib/wallet.functions";
import { cn } from "@/lib/utils";

export function GatewayPicker({
  methods,
  value,
  onChange,
}: {
  methods: PaymentMethod[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {methods.map((m) => {
        const active = m.id === value;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id)}
            className={cn(
              "rounded-2xl border p-4 text-left transition-all",
              active
                ? "border-gold/60 bg-secondary shadow-[var(--shadow-lift)]"
                : "bg-card/60 hover:border-gold/30 hover:bg-secondary/60",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-sm tracking-tight">{m.name}</p>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[0.6rem] uppercase tracking-[0.18em] text-muted-foreground ring-1 ring-border">
                {m.type}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{m.description}</p>
            <p className="mt-3 text-[0.68rem] text-muted-foreground">
              {formatCents(m.min_cents)} – {formatCents(m.max_cents)}
              {Number(m.fee_percent) > 0 ? ` · ${m.fee_percent}% fee` : " · no fee"}
            </p>
          </button>
        );
      })}
    </div>
  );
}

export function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-background/60 px-4 py-3">
      <div className="min-w-0">
        <p className="text-[0.6rem] uppercase tracking-[0.22em] text-muted-foreground">{label}</p>
        <p className="truncate font-mono text-sm">{value}</p>
      </div>
      <Button
        type="button"
        variant="glass"
        size="sm"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
      >
        <Copy className="h-3.5 w-3.5" />
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

export function GatewayInstructions({ method }: { method: PaymentMethod }) {
  const qr = method.qr_image_url;
  return (
    <div className="space-y-3 rounded-2xl border bg-secondary/40 p-5">
      <p className="text-[0.62rem] uppercase tracking-[0.26em] text-gold">How it works</p>
      <p className="text-sm leading-relaxed text-muted-foreground">{method.instructions}</p>
      {method.wallet_address && <CopyRow label="Pay to address" value={method.wallet_address} />}
      {qr ? (
        <img
          src={qr}
          alt={`${method.name} payment QR code`}
          loading="lazy"
          className="mx-auto h-40 w-40 rounded-xl border bg-background object-contain p-2"
        />
      ) : method.wallet_address ? (
        <p className="flex items-center justify-center gap-2 rounded-xl border border-dashed py-6 text-xs text-muted-foreground">
          <QrCode className="h-4 w-4" /> QR code not configured for this gateway
        </p>
      ) : null}
      {method.processing_time && (
        <p className="text-xs text-muted-foreground">Processing time: {method.processing_time}</p>
      )}
    </div>
  );
}

/** Renders the admin-configured dynamic form for a gateway. */
export function GatewayFields({
  method,
  values,
  onChange,
}: {
  method: PaymentMethod;
  values: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
}) {
  const fields = useMemo<GatewayField[]>(() => parseFields(method.fields), [method.fields]);
  if (!fields.length) return null;

  const set = (key: string, v: string) => onChange({ ...values, [key]: v });

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => (
        <div key={f.key} className={cn("space-y-2", f.type === "textarea" && "sm:col-span-2")}>
          <Label htmlFor={`f-${f.key}`}>
            {f.label}
            {f.required && <span className="ml-1 text-gold">*</span>}
          </Label>
          {f.type === "textarea" ? (
            <Textarea
              id={`f-${f.key}`}
              value={values[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value)}
              placeholder={f.placeholder}
              rows={3}
            />
          ) : f.type === "select" ? (
            <select
              id={`f-${f.key}`}
              value={values[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value)}
              className="h-11 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Select…</option>
              {(f.options ?? []).map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          ) : (
            <Input
              id={`f-${f.key}`}
              type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
              value={values[f.key] ?? ""}
              onChange={(e) => set(f.key, e.target.value)}
              placeholder={f.placeholder}
            />
          )}
          {f.help && <p className="text-xs text-muted-foreground">{f.help}</p>}
        </div>
      ))}
    </div>
  );
}
