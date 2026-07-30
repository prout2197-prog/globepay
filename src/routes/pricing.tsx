import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing & Fees — Global Next Pay" },
      { name: "description", content: "Card issuing fees, deposit and withdrawal charges, and subscription pricing across every Global Next Pay tier." },
      { property: "og:title", content: "Pricing & Fees — Global Next Pay" },
      { property: "og:description", content: "Card issuing fees, deposit and withdrawal charges, and subscription pricing across every Global Next Pay tier." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const PLANS = [
  {
    name: "Silver",
    price: "$0",
    desc: "For testing, developers, and personal international payments.",
    features: [
      "Up to 2 active virtual cards",
      "$2,000 daily transaction limits",
      "1.5% withdrawal processing fee",
      "Standard support channels",
      "1 free Lucky Wheel spin / week",
    ],
    cta: "Start for free",
    popular: false,
    cardBg: "border-border/60 bg-black/30",
  },
  {
    name: "Gold",
    price: "$9",
    period: "/mo",
    desc: "For growing builders, high-volume shoppers, and active treasurers.",
    features: [
      "Up to 25 active virtual cards",
      "$50,000 daily transaction limits",
      "1.0% withdrawal processing fee",
      "Priority email and chat support",
      "1 free Lucky Wheel spin / day",
      "Access to premium mining plans",
    ],
    cta: "Upgrade to Gold",
    popular: true,
    cardBg: "border-gold/60 bg-gold/5",
  },
  {
    name: "Enterprise",
    price: "$99",
    period: "/mo",
    desc: "For full-scale corporations, ad networks, and massive budgets.",
    features: [
      "Unlimited active virtual cards",
      "Custom daily transaction limits",
      "0.5% withdrawal processing fee",
      "24/7 dedicated account manager",
      "5 free Lucky Wheel spins / day",
      "Bespoke mining contracts",
      "Custom payout webhooks",
    ],
    cta: "Contact Sales",
    popular: false,
    cardBg: "border-emerald-500/60 bg-emerald-500/5",
  },
];

function Page() {
  return (
    <MarketingLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden mx-auto max-w-6xl px-5 pt-36 pb-12 lg:px-8">
        <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-30">
          <div className="h-[400px] w-[600px] rounded-full bg-emerald-500/5 blur-[120px]" />
          <div className="h-[300px] w-[300px] rounded-full bg-gold/10 blur-[100px]" />
        </div>

        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold font-semibold">Pricing & Plans</p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4.2rem)] font-bold leading-none tracking-tight text-foreground">
              Transparent, <span className="bg-gradient-to-r from-gold via-emerald-400 to-emerald-600 bg-clip-text text-transparent">tier-based pricing</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Choose the plan matching your velocity. Scale virtual card limits, lower withdrawal friction, and maximize mining yields with zero hidden fees.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Pricing Grid */}
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                className={`relative border rounded-3xl p-8 flex flex-col justify-between hover:scale-[1.01] transition-all duration-300 ${plan.cardBg}`}
              >
                {plan.popular && (
                  <div className="absolute top-0 right-8 -translate-y-1/2 bg-gold text-black text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full shadow-lg">
                    Most Popular
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  <p className="text-xs text-muted-foreground mt-2 leading-relaxed min-h-[40px]">{plan.desc}</p>
                  <div className="mt-5 flex items-baseline text-white">
                    <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
                    {plan.period && <span className="text-xs font-semibold ml-1 text-muted-foreground">{plan.period}</span>}
                  </div>

                  <ul className="mt-8 space-y-4">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-3 text-xs text-muted-foreground">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-border/40">
                  <Link to="/auth/register">
                    <Button variant={plan.popular ? "gilt" : "outline"} className="w-full text-xs">
                      {plan.cta}
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Global Transaction Fee Table */}
      <section className="mx-auto max-w-4xl px-5 py-16 lg:px-8 border-t border-border/40">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <h2 className="text-xl font-bold tracking-tight text-white">Additional Platform Rates</h2>
            <p className="text-xs text-muted-foreground mt-2">No surprises. Here is how our operational ledger handles transaction rates.</p>
          </div>
        </Reveal>

        <Reveal>
          <div className="mt-8 border border-border/60 surface-glass rounded-2xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border/60 bg-black/40 text-muted-foreground">
                  <th className="p-4 font-semibold">Service Type</th>
                  <th className="p-4 font-semibold text-right">Fee Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-white">
                <tr>
                  <td className="p-4 text-muted-foreground">Account Setup & Onboarding</td>
                  <td className="p-4 text-right font-semibold text-emerald-400">Free</td>
                </tr>
                <tr>
                  <td className="p-4 text-muted-foreground">Local Bank & ACH Deposits</td>
                  <td className="p-4 text-right font-semibold">0%</td>
                </tr>
                <tr>
                  <td className="p-4 text-muted-foreground">SEPA & SWIFT Wire Deposits</td>
                  <td className="p-4 text-right font-semibold">0%</td>
                </tr>
                <tr>
                  <td className="p-4 text-muted-foreground">Virtual Card Issuance (Per card)</td>
                  <td className="p-4 text-right font-semibold text-emerald-400">Free</td>
                </tr>
                <tr>
                  <td className="p-4 text-muted-foreground">Foreign Exchange (FX) markup</td>
                  <td className="p-4 text-right font-semibold text-emerald-400">0% (Interbank rates)</td>
                </tr>
                <tr>
                  <td className="p-4 text-muted-foreground">Internal Member Transfer</td>
                  <td className="p-4 text-right font-semibold">Free</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
