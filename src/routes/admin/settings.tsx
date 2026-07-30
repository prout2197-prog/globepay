import { useEffect, useState, useId } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { adminSaveSettings } from "@/lib/admin.functions";
import { DEFAULT_SETTINGS, siteSettingsQuery, type SiteSettings } from "@/lib/settings.functions";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Site Settings | Global Next Pay Admin" },
      { name: "description", content: "Brand, currency, fees and bonus configuration for the platform." },
      { property: "og:title", content: "Site Settings | Global Next Pay Admin" },
      { property: "og:description", content: "Brand, currency, fees and bonus configuration for the platform." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const save = useServerFn(adminSaveSettings);
  const op = useOperation();
  const qc = useQueryClient();
  const query = useQuery(siteSettingsQuery());
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    if (query.data) setForm(query.data);
  }, [query.data]);

  function submit() {
    void op.run({
      title: "Save site settings",
      success: "Settings updated across the platform.",
      action: async () => {
        await save({ data: form });
      },
      onAcknowledge: () => void qc.invalidateQueries({ queryKey: ["site-settings"] }),
    });
  }

  return (
    <AdminShell title="Site settings" subtitle="Brand, currency, fees and member bonuses">
      {query.isLoading ? (
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      ) : (
        <div className="grid max-w-3xl gap-6">
          <Section title="Brand">
            <Field label="Name" value={form.brand.name} onChange={(v) => setForm({ ...form, brand: { ...form.brand, name: v } })} />
            <Field label="Short name" value={form.brand.short_name} onChange={(v) => setForm({ ...form, brand: { ...form.brand, short_name: v } })} />
            <Field label="Tagline" value={form.brand.tagline} onChange={(v) => setForm({ ...form, brand: { ...form.brand, tagline: v } })} />
            <Field label="Support email" value={form.brand.support_email} onChange={(v) => setForm({ ...form, brand: { ...form.brand, support_email: v } })} />
          </Section>

          <Section title="Currency">
            <Field label="Code" value={form.currency.code} onChange={(v) => setForm({ ...form, currency: { ...form.currency, code: v.toUpperCase() } })} />
            <Field label="Symbol" value={form.currency.symbol} onChange={(v) => setForm({ ...form, currency: { ...form.currency, symbol: v } })} />
          </Section>

          <Section title="Bonuses">
            <Field label="Signup bonus" value={String(form.bonuses.signup_bonus)} onChange={(v) => setForm({ ...form, bonuses: { ...form.bonuses, signup_bonus: Number(v) || 0 } })} />
            <Field label="Referral bonus" value={String(form.bonuses.referral_bonus)} onChange={(v) => setForm({ ...form, bonuses: { ...form.bonuses, referral_bonus: Number(v) || 0 } })} />
          </Section>

          <Section title="Fees (%)">
            <Field label="Deposit" value={String(form.fees.deposit_percent)} onChange={(v) => setForm({ ...form, fees: { ...form.fees, deposit_percent: Number(v) || 0 } })} />
            <Field label="Withdrawal" value={String(form.fees.withdrawal_percent)} onChange={(v) => setForm({ ...form, fees: { ...form.fees, withdrawal_percent: Number(v) || 0 } })} />
            <Field label="Transfer" value={String(form.fees.transfer_percent)} onChange={(v) => setForm({ ...form, fees: { ...form.fees, transfer_percent: Number(v) || 0 } })} />
          </Section>

          <Section title="Security (Captcha)">
            <ToggleField
              label="Enable Captcha"
              checked={form.captcha?.enabled ?? false}
              onChange={(v) => setForm({ ...form, captcha: { ...(form.captcha ?? { site_key: "", secret_key: "" }), enabled: v } })}
            />
            <div className="hidden sm:block"></div>
            <Field
              label="Site Key"
              value={form.captcha?.site_key ?? ""}
              onChange={(v) => setForm({ ...form, captcha: { ...(form.captcha ?? { enabled: false, secret_key: "" }), site_key: v } })}
            />
            <Field
              label="Secret Key"
              value={form.captcha?.secret_key ?? ""}
              onChange={(v) => setForm({ ...form, captcha: { ...(form.captcha ?? { enabled: false, site_key: "" }), secret_key: v } })}
            />
          </Section>

          <Section title="Compliance (Cookies)">
            <ToggleField
              label="Enable Cookie Banner"
              checked={form.cookies?.consent_enabled ?? false}
              onChange={(v) => setForm({ ...form, cookies: { ...(form.cookies ?? { privacy_policy_url: "", expiry_days: 30 }), consent_enabled: v } })}
            />
            <div className="hidden sm:block"></div>
            <Field
              label="Privacy Policy URL"
              value={form.cookies?.privacy_policy_url ?? ""}
              onChange={(v) => setForm({ ...form, cookies: { ...(form.cookies ?? { consent_enabled: false, expiry_days: 30 }), privacy_policy_url: v } })}
            />
            <Field
              label="Consent Expiry (Days)"
              value={String(form.cookies?.expiry_days ?? 30)}
              onChange={(v) => setForm({ ...form, cookies: { ...(form.cookies ?? { consent_enabled: false, privacy_policy_url: "" }), expiry_days: Number(v) || 30 } })}
            />
          </Section>

          <Button variant="gilt" size="lg" onClick={submit}>
            Save settings
          </Button>
        </div>
      )}
    </AdminShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="surface-glass rounded-2xl border p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="focus-visible:ring-2 focus-visible:ring-gold" />
    </div>
  );
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/50 bg-black/20 p-3">
      <Label htmlFor={id} className="cursor-pointer select-none text-sm">{label}</Label>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-border text-gold focus:ring-gold focus:ring-offset-0 bg-transparent"
      />
    </div>
  );
}