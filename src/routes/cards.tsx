import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";
import { CreditCard, Eye, Shield, Smartphone, Zap } from "lucide-react";

export const Route = createFileRoute("/cards")({
  head: () => ({
    meta: [
      { title: "Virtual Card Tiers — Global Next Pay" },
      { name: "description", content: "Compare Silver, Gold, Platinum, World, World Elite and Business virtual cards with their limits and fees." },
      { property: "og:title", content: "Virtual Card Tiers — Global Next Pay" },
      { property: "og:description", content: "Compare Silver, Gold, Platinum, World, World Elite and Business virtual cards with their limits and fees." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const CARD_TIERS = [
  {
    name: "Silver",
    daily: "$2,000",
    monthly: "$10,000",
    price: "Free",
    class: "from-slate-400 to-slate-600",
    desc: "Perfect for testing and personal micro-payments.",
  },
  {
    name: "Gold",
    daily: "$10,000",
    monthly: "$50,000",
    price: "$5/mo",
    class: "from-amber-400 via-amber-500 to-amber-600",
    desc: "Tailored for active online shoppers and subscriptions.",
  },
  {
    name: "Platinum",
    daily: "$50,000",
    monthly: "$250,000",
    price: "$15/mo",
    class: "from-emerald-400 via-emerald-600 to-teal-800",
    desc: "Built for global travelers with zero cross-border fees.",
  },
  {
    name: "World",
    daily: "$100,000",
    monthly: "$500,000",
    price: "$49/mo",
    class: "from-indigo-600 via-indigo-800 to-purple-900",
    desc: "Elite limits and dedicated premium concierge access.",
  },
  {
    name: "World Elite",
    daily: "$250,000",
    monthly: "$1,500,000",
    price: "$119/mo",
    class: "from-neutral-800 via-neutral-700 to-neutral-900",
    border: "border-gold/30",
    desc: "Unparalleled spending capabilities and bespoke benefits.",
  },
  {
    name: "Business",
    daily: "$1,000,000",
    monthly: "Unlimited",
    price: "$249/mo",
    class: "from-yellow-600 via-yellow-500 to-amber-800",
    desc: "For media buyers, ad networks, and corporate treasuries.",
  },
];

function Page() {
  return (
    <MarketingLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden mx-auto max-w-6xl px-5 pt-36 pb-12 lg:px-8">
        <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-35">
          <div className="h-[450px] w-[700px] rounded-full bg-emerald-500/10 blur-[130px]" />
          <div className="h-[300px] w-[300px] rounded-full bg-gold/5 blur-[90px]" />
        </div>

        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold font-semibold">Virtual Cards</p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4.2rem)] font-bold leading-none tracking-tight text-foreground">
              Six card tiers, <span className="bg-gradient-to-r from-gold via-emerald-400 to-emerald-600 bg-clip-text text-transparent">one issuing engine</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Issue Visa/Mastercard virtual cards on-demand. Instantly fund, configure merchant rules, and track corporate spend with our next-generation ledger API.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Card Carousel / Grid */}
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
        <Reveal>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {CARD_TIERS.map((tier) => (
              <div
                key={tier.name}
                className="surface-glass rounded-3xl border border-border/80 p-6 flex flex-col justify-between hover:border-gold/40 transition-all duration-300"
              >
                {/* Visual Card Mock */}
                <div
                  className={`w-full aspect-[1.586/1] rounded-2xl bg-gradient-to-br ${tier.class} p-5 text-white flex flex-col justify-between shadow-lg relative overflow-hidden border ${tier.border || "border-white/10"}`}
                >
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-8 -mt-8" />
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-xs uppercase tracking-widest font-semibold opacity-80">{tier.name}</div>
                      <div className="text-[10px] opacity-60 mt-0.5">VIRTUAL DEBIT</div>
                    </div>
                    <CreditCard className="h-5 w-5 opacity-90" />
                  </div>
                  <div>
                    <div className="text-sm font-mono tracking-widest">••••  ••••  ••••  1837</div>
                    <div className="flex justify-between items-end mt-4">
                      <div>
                        <div className="text-[7px] uppercase opacity-55">Cardholder</div>
                        <div className="text-[10px] font-medium font-mono uppercase tracking-wider">GLOBAL NEXT MEMBER</div>
                      </div>
                      <div className="text-[10px] font-mono opacity-80">12/28</div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-white">{tier.name} Tier</h3>
                    <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{tier.desc}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-border/40 pt-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">Daily Limit</span>
                      <div className="font-semibold text-white mt-0.5">{tier.daily}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Monthly Limit</span>
                      <div className="font-semibold text-white mt-0.5">{tier.monthly}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/40 pt-4">
                    <span className="text-sm text-muted-foreground">{tier.price}</span>
                    <Link to="/auth/register">
                      <span className="text-xs font-semibold text-gold hover:underline">Get started →</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Spending Controls Features */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8 border-t border-border/40">
        <Reveal>
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl font-bold tracking-tight text-white">Granular Programmatic Controls</h2>
            <p className="text-sm text-muted-foreground mt-2">
              Every card issued from GNP runs on a programmable rules layer, reducing operational risk.
            </p>
          </div>
        </Reveal>

        <Reveal>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mt-12">
            <div className="p-5 border border-border/50 rounded-2xl bg-black/20">
              <Zap className="h-5 w-5 text-gold" />
              <h3 className="text-sm font-semibold mt-3 text-white">Instant Issuing</h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">Create and activate virtual cards instantly within the dashboard or via API.</p>
            </div>
            <div className="p-5 border border-border/50 rounded-2xl bg-black/20">
              <Eye className="h-5 w-5 text-emerald-400" />
              <h3 className="text-sm font-semibold mt-3 text-white">Dynamic Merchandising</h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">Lock cards to specific merchants (e.g. AWS, Facebook Ads) to prevent overcharges.</p>
            </div>
            <div className="p-5 border border-border/50 rounded-2xl bg-black/20">
              <Shield className="h-5 w-5 text-white" />
              <h3 className="text-sm font-semibold mt-3 text-white">Auto-Freeze</h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">Freeze a card instantly if suspicious activity is detected, and unfreeze in one tap.</p>
            </div>
            <div className="p-5 border border-border/50 rounded-2xl bg-black/20">
              <Smartphone className="h-5 w-5 text-emerald-500" />
              <h3 className="text-sm font-semibold mt-3 text-white">Zero FX Markup</h3>
              <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">Transact in over 140 currencies with clean interbank exchange rates.</p>
            </div>
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
