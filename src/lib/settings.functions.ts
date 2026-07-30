import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type BrandSettings = {
  name: string;
  short_name: string;
  tagline: string;
  support_email: string;
};

export type SiteSettings = {
  brand: BrandSettings;
  currency: { code: string; symbol: string };
  bonuses: { signup_bonus: number; referral_bonus: number };
  fees: { withdrawal_percent: number; transfer_percent: number; deposit_percent: number };
  captcha: { enabled: boolean; site_key: string | null; secret_key: string | null };
  cookies: { consent_enabled: boolean; privacy_policy_url: string | null; expiry_days: number };
};

export const DEFAULT_SETTINGS: SiteSettings = {
  brand: {
    name: "Global Next Pay",
    short_name: "GNP",
    tagline: "Enterprise-grade global payments, virtual cards and treasury.",
    support_email: "support@globalnextpay.com",
  },
  currency: { code: "USD", symbol: "$" },
  bonuses: { signup_bonus: 100, referral_bonus: 100 },
  fees: { withdrawal_percent: 1.5, transfer_percent: 0, deposit_percent: 0 },
  captcha: { enabled: false, site_key: "", secret_key: "" },
  cookies: { consent_enabled: true, privacy_policy_url: "/privacy", expiry_days: 30 },
};

export const getSiteSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteSettings> => {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return DEFAULT_SETTINGS;

    const client = createClient<Database>(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const { data } = await client.from("site_settings").select("key, value").eq("is_public", true);
    if (!data) return DEFAULT_SETTINGS;

    const map = Object.fromEntries(data.map((row) => [row.key, row.value])) as Record<string, unknown>;
    return {
      brand: { ...DEFAULT_SETTINGS.brand, ...((map.brand as object) ?? {}) },
      currency: { ...DEFAULT_SETTINGS.currency, ...((map.currency as object) ?? {}) },
      bonuses: { ...DEFAULT_SETTINGS.bonuses, ...((map.bonuses as object) ?? {}) },
      fees: { ...DEFAULT_SETTINGS.fees, ...((map.fees as object) ?? {}) },
      captcha: { ...DEFAULT_SETTINGS.captcha, ...((map.captcha as object) ?? {}) },
      cookies: { ...DEFAULT_SETTINGS.cookies, ...((map.cookies as object) ?? {}) },
    };
  },
);

export const siteSettingsQuery = () =>
  queryOptions({
    queryKey: ["site-settings"],
    queryFn: () => getSiteSettings(),
    staleTime: 5 * 60_000,
  });
