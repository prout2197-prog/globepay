import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";
import { Coins, Globe, Key, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Platform Features — Global Next Pay" },
      { name: "description", content: "Explore multi-currency wallets, card issuing, payment corridors, rewards and compliance." },
      { property: "og:title", content: "Platform Features — Global Next Pay" },
      { property: "og:description", content: "Explore multi-currency wallets, card issuing, payment corridors, rewards and compliance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const FEATURES = [
  {
    icon: Globe,
    title: "Multi-Currency Wallets",
    desc: "Hold and exchange USD, EUR, GBP, SGD, and more. Maintain independent ledger balances with zero cross-talk.",
    color: "text-gold",
  },
  {
    icon: Coins,
    title: "High-Velocity Corridors",
    desc: "Integrate localized bank deposits, SEPA instant rails, ACH transfers, and cryptocurrency payment paths.",
    color: "text-emerald-400",
  },
  {
    icon: Key,
    title: "Card Issuing Engine",
    desc: "Deploy custom branded Visa/Mastercard virtual cards in seconds. Restrict daily spend limits and freeze on the fly.",
    color: "text-white",
  },
  {
    icon: Sparkles,
    title: "Lucky Wheel Rewards",
    desc: "Boost engagement with our built-in spin-to-win mechanics. Reward members with custom bonuses and promotional tiers.",
    color: "text-gold",
  },
  {
    icon: ShieldCheck,
    title: "Enterprise Compliance Queue",
    desc: "Configure automated Cloudflare Turnstile bot checks, country-aware onboarding forms, and manual KYC review systems.",
    color: "text-emerald-500",
  },
  {
    icon: TrendingUp,
    title: "Cloud Treasury & Mining Yields",
    desc: "Deploy excess capital into curated mining contracts or staking programs to earn continuous hourly yield.",
    color: "text-white",
  },
];

function Page() {
  return (
    <MarketingLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden mx-auto max-w-6xl px-5 pt-36 pb-12 lg:px-8">
        <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-30">
          <div className="h-[400px] w-[600px] rounded-full bg-emerald-500/10 blur-[120px]" />
          <div className="h-[300px] w-[300px] rounded-full bg-gold/5 blur-[90px]" />
        </div>

        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold font-semibold">Features</p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4.2rem)] font-bold leading-none tracking-tight text-foreground">
              Payments, treasury and <span className="bg-gradient-to-r from-gold via-emerald-400 to-emerald-600 bg-clip-text text-transparent">yield in one ledger</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Explore the full suite of financial tools engineered to help operators, treasuries, and founders scale without barriers.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Grid Showcase */}
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
        <Reveal>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="surface-glass rounded-3xl border border-border/80 p-6 flex flex-col justify-between hover:border-gold/40 transition-all duration-300 group"
                >
                  <div className="space-y-4">
                    <div className="h-10 w-10 rounded-xl bg-black/30 border border-border/50 flex items-center justify-center group-hover:border-gold/40 transition-colors">
                      <Icon className={`h-5 w-5 ${feat.color}`} />
                    </div>
                    <h3 className="text-lg font-bold text-white">{feat.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{feat.desc}</p>
                  </div>
                  <div className="mt-6 border-t border-border/30 pt-4 flex justify-between items-center">
                    <span className="text-[10px] text-muted-foreground uppercase tracking-widest">Enterprise Ready</span>
                    <Link to="/auth/register" className="text-xs font-medium text-gold hover:underline">
                      Deploy →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </section>

      {/* Deep-Dive Compliance Section */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8 border-t border-border/40 grid md:grid-cols-2 gap-12 items-center">
        <Reveal>
          <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight text-white">Automated Compliance, Bulletproof Security</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Global Next Pay builds strict, audit-ready compliance checks directly into our flow. Run custom verification models with local regulatory alignment automatically.
            </p>
            <ul className="space-y-3 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Automated country-aware verification forms
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Private encrypted document hosting buckets
              </li>
              <li className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-white" /> Real-time administrative audit logs and dual-approval workflows
              </li>
            </ul>
          </div>
        </Reveal>

        <Reveal>
          <div className="p-8 border border-border/60 surface-glass rounded-3xl relative overflow-hidden flex flex-col justify-center">
            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/5 to-gold/5 pointer-events-none" />
            <h3 className="text-sm font-semibold text-white">GNP Security Stats</h3>
            <div className="mt-6 space-y-4 text-xs">
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">SSL Encryption</span>
                <span className="text-emerald-400 font-mono">SHA-256 AES</span>
              </div>
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">Bot Protection</span>
                <span className="text-white font-mono">CF Turnstile</span>
              </div>
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">Dual Custody Ledger</span>
                <span className="text-gold font-mono">Active/Locked Separation</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">API Rate Limiting</span>
                <span className="text-white font-mono">Redis-backed Token Bucket</span>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
