import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "motion/react";
import { Loader2, Settings, ShieldAlert, Award, Percent, Globe } from "lucide-react";

import { AdminShell } from "@/components/admin/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { adminSaveSettings } from "@/lib/admin.functions";
import { getSiteSettings, SiteSettings, DEFAULT_SETTINGS } from "@/lib/settings.functions";

export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Site Settings | Admin Console" },
      { name: "description", content: "Configure global branding, base currencies, promotions, and fee rates." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSettingsPage,
});

function AdminSettingsPage() {
  const qc = useQueryClient();
  const op = useOperation();
  const getSettings = useServerFn(getSiteSettings);
  const saveSettings = useServerFn(adminSaveSettings);

  const { data, isLoading } = useQuery({
    queryKey: ["site-settings"],
    queryFn: () => getSettings(),
  });

  // Local state for settings form
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    if (data) {
      setSettings(data);
    }
  }, [data]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await op.run({
      title: "Save global configurations",
      success: "Site configurations successfully saved and updated.",
      action: async () => {
        await saveSettings(settings);
      },
      onAcknowledge: () => {
        qc.invalidateQueries({ queryKey: ["site-settings"] });
      },
    });
  }

  if (isLoading) {
    return (
      <AdminShell title="Site Settings">
        <div className="grid place-items-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell title="Site Settings" subtitle="Configure system parameters, branding identities, invite programs, and processing fees">
      <AdminSettingsPageContent>
        <form onSubmit={handleSubmit} className="space-y-8 max-w-4xl">
        {/* Branding Configuration */}
        <section className="surface-glass rounded-2xl border p-6 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gold flex items-center gap-2">
            <Globe className="h-4 w-4" /> Global Identity
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="brand-name">Platform Corporate Name</Label>
              <Input
                id="brand-name"
                value={settings.brand.name}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  brand: { ...p.brand, name: e.target.value }
                }))}
                required
              />
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="brand-short">Short Name (Abbreviation)</Label>
              <Input
                id="brand-short"
                value={settings.brand.short_name}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  brand: { ...p.brand, short_name: e.target.value }
                }))}
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="brand-tagline">Brand Tagline</Label>
              <Input
                id="brand-tagline"
                value={settings.brand.tagline}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  brand: { ...p.brand, tagline: e.target.value }
                }))}
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="brand-support">Helpdesk / Compliance Support Email</Label>
              <Input
                id="brand-support"
                type="email"
                value={settings.brand.support_email}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  brand: { ...p.brand, support_email: e.target.value }
                }))}
                required
              />
            </div>
          </div>
        </section>

        {/* Currency Settings */}
        <section className="surface-glass rounded-2xl border p-6 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gold flex items-center gap-2">
            <Settings className="h-4 w-4" /> Currency Operations
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="curr-code">Primary Currency ISO Code</Label>
              <Input
                id="curr-code"
                placeholder="USD, EUR, GBP"
                value={settings.currency.code}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  currency: { ...p.currency, code: e.target.value.toUpperCase().trim() }
                }))}
                maxLength={3}
                required
              />
            </div>
            
            <div className="space-y-1.5">
              <Label htmlFor="curr-sym">Currency Symbol</Label>
              <Input
                id="curr-sym"
                placeholder="$, €, £"
                value={settings.currency.symbol}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  currency: { ...p.currency, symbol: e.target.value.trim() }
                }))}
                required
              />
            </div>
          </div>
        </section>

        {/* Promo Incentives */}
        <section className="surface-glass rounded-2xl border p-6 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gold flex items-center gap-2">
            <Award className="h-4 w-4" /> Affiliate & Onboarding Incentives
          </h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="bonus-signup">New Signup Reward ({settings.currency.symbol})</Label>
              <Input
                id="bonus-signup"
                type="number"
                min="0"
                value={settings.bonuses.signup_bonus}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  bonuses: { ...p.bonuses, signup_bonus: parseFloat(e.target.value) || 0 }
                }))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bonus-refer">Referral Credit Reward ({settings.currency.symbol})</Label>
              <Input
                id="bonus-refer"
                type="number"
                min="0"
                value={settings.bonuses.referral_bonus}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  bonuses: { ...p.bonuses, referral_bonus: parseFloat(e.target.value) || 0 }
                }))}
                required
              />
            </div>
          </div>
        </section>

        {/* Service Fees */}
        <section className="surface-glass rounded-2xl border p-6 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gold flex items-center gap-2">
            <Percent className="h-4 w-4" /> Processing Rates
          </h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="fee-withdraw">Withdrawal Processing Fee (%)</Label>
              <Input
                id="fee-withdraw"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={settings.fees.withdrawal_percent}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  fees: { ...p.fees, withdrawal_percent: parseFloat(e.target.value) || 0 }
                }))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fee-transfer">Peer Transfer Processing Fee (%)</Label>
              <Input
                id="fee-transfer"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={settings.fees.transfer_percent}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  fees: { ...p.fees, transfer_percent: parseFloat(e.target.value) || 0 }
                }))}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fee-deposit">Deposit Gateway Fee (%)</Label>
              <Input
                id="fee-deposit"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={settings.fees.deposit_percent}
                onChange={(e) => setSettings(p => ({
                  ...p,
                  fees: { ...p.fees, deposit_percent: parseFloat(e.target.value) || 0 }
                }))}
                required
              />
            </div>
          </div>
        </section>

        {/* Submit Actions */}
        <div className="flex justify-end pt-4">
          <Button type="submit" variant="gilt" size="lg" className="w-full sm:w-auto px-12">
            Publish Platform Configurations
          </Button>
        </div>
      </form>
      </AdminSettingsPageContent>
    </AdminShell>
  );
}

// Wrap inside container for local scope/motion transitions
function AdminSettingsPageContent({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {children}
    </motion.div>
  );
}
