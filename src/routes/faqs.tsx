import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";
import { ChevronDown } from "lucide-react";

export const Route = createFileRoute("/faqs")({
  head: () => ({
    meta: [
      { title: "FAQs — Global Next Pay" },
      { name: "description", content: "Frequently asked questions about Global Next Pay wallets, virtual cards, limits, KYC and rewards." },
      { property: "og:title", content: "FAQs — Global Next Pay" },
      { property: "og:description", content: "Frequently asked questions about Global Next Pay wallets, virtual cards, limits, KYC and rewards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const FAQ_CATEGORIES = [
  {
    title: "Account & KYC",
    items: [
      {
        q: "How long does KYC verification take?",
        a: "Identity verification is automated and typically completes in under 30 minutes. If your documents require manual review, our compliance desk will process them within 24 hours.",
      },
      {
        q: "Can I open a corporate account?",
        a: "Yes. During registration, choose 'Corporate Account' to onboard your company. You will need to provide your business registration number and incorporate details.",
      },
    ],
  },
  {
    title: "Wallets & Transfers",
    items: [
      {
        q: "What deposit methods do you support?",
        a: "We support ACH transfers (US), local bank networks, SEPA instant wires (EU), SWIFT international transfers, and major cryptocurrency assets.",
      },
      {
        q: "How fast do withdrawals settle?",
        a: "Withdrawals via local rails settle within 1 business day. SWIFT wire withdrawals require 1-3 business days. Cryptocurrency withdrawals are initiated immediately and settle in minutes.",
      },
    ],
  },
  {
    title: "Virtual Cards",
    items: [
      {
        q: "Are there any card generation fees?",
        a: "No. Generating virtual Visa/Mastercard debit cards is completely free across all Silver, Gold, and Enterprise subscription tiers.",
      },
      {
        q: "Can I block a card to a single merchant?",
        a: "Yes. Our cards support programmable locks. Once a card is used at a merchant (like AWS or Google Ads), it locks to that merchant, preventing other sites from charging it.",
      },
    ],
  },
  {
    title: "Lucky Wheel Rewards",
    items: [
      {
        q: "How do I earn Lucky Wheel spins?",
        a: "Spins are granted as bonuses on registration, referral conversions, and automatically refreshed (weekly on Silver, daily on Gold/Enterprise plans).",
      },
      {
        q: "What can I win from the wheel?",
        a: "Rewards range from instant account balance credits (USD/EUR/GBP) to withdrawal fee waiver vouchers and temporary tier upgrades.",
      },
    ],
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
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold font-semibold">Help Desk</p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4.2rem)] font-bold leading-none tracking-tight text-foreground">
              Frequently asked <span className="bg-gradient-to-r from-gold via-emerald-400 to-emerald-600 bg-clip-text text-transparent">questions</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Have questions about limits, card schemes, KYC requirements, or balance settlements? We have answers.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Accordion List */}
      <section className="mx-auto max-w-3xl px-5 py-12 lg:px-8">
        <Reveal>
          <div className="space-y-10">
            {FAQ_CATEGORIES.map((cat) => (
              <div key={cat.title} className="space-y-4">
                <h2 className="text-sm font-bold text-gold uppercase tracking-wider border-b border-border/40 pb-2">
                  {cat.title}
                </h2>
                <div className="space-y-2">
                  {cat.items.map((item, idx) => (
                    <AccordionItem key={idx} q={item.q} a={item.a} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}

function AccordionItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-border/60 surface-glass rounded-xl overflow-hidden transition-colors hover:border-border">
      <button
        onClick={() => setOpen(!open)}
        className="w-full p-4 flex items-center justify-between text-left text-sm font-semibold text-white focus:outline-none"
      >
        <span>{q}</span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="p-4 pt-0 text-xs text-muted-foreground leading-relaxed border-t border-border/20 bg-black/10">
          {a}
        </div>
      )}
    </div>
  );
}
