import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import {
  ArrowRight,
  ShieldCheck,
  Globe2,
  CreditCard,
  Cpu,
  Wallet,
  ArrowUpRight,
  Lock,
  Zap,
  BadgeCheck,
} from "lucide-react";

import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";
import { VirtualCard } from "@/components/cards/VirtualCard";
import { Button } from "@/components/ui/button";
import { useBrand } from "@/hooks/use-brand";
import heroBg from "@/assets/hero-bg.jpg";
import globalNetwork from "@/assets/global-network.jpg";
import securityVault from "@/assets/security-vault.jpg";
import cardMacro from "@/assets/card-macro.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Global Next Pay — Virtual Cards, Global Payments & Treasury" },
      {
        name: "description",
        content:
          "Issue virtual cards, move money across 180+ corridors, run mining plans and manage KYC in one enterprise-grade payment platform.",
      },
      { property: "og:title", content: "Global Next Pay — Enterprise Payment Infrastructure" },
      {
        property: "og:description",
        content:
          "Virtual card issuing, multi-currency wallets, manual deposit and withdrawal gateways, and compliance-grade KYC.",
      },
      { property: "og:image", content: "/ogimage.png" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "/ogimage.png" },
    ],
  }),
  component: LandingPage,
});

const STATS = [
  { value: "180+", label: "Payment corridors" },
  { value: "$4.2B", label: "Processed annually" },
  { value: "99.99%", label: "Ledger uptime" },
  { value: "38", label: "Settlement currencies" },
];

const PILLARS = [
  {
    icon: CreditCard,
    title: "Instant virtual card issuing",
    body: "Spin up branded Visa and Mastercard credentials in seconds, with per-card limits, freeze controls and live authorisation streams.",
  },
  {
    icon: Globe2,
    title: "Borderless settlement",
    body: "Route payouts through bank rails, stablecoins or local networks. Every corridor is configurable down to the field level.",
  },
  {
    icon: ShieldCheck,
    title: "Compliance-grade KYC",
    body: "Country-aware identity flows that request precisely the documents each jurisdiction requires — nothing more.",
  },
  {
    icon: Cpu,
    title: "Yield & mining programmes",
    body: "Structured hash-rate plans with transparent daily accrual, contract windows and automated wallet credit.",
  },
  {
    icon: Wallet,
    title: "Unified treasury ledger",
    body: "One double-entry ledger behind wallets, cards, transfers and payouts. Every movement is reconcilable.",
  },
  {
    icon: Lock,
    title: "Bank-grade controls",
    body: "Role-scoped administration, row-level data isolation, audit trails and encrypted document vaults by default.",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Open your account",
    body: "Choose a personal or corporate profile. The wizard adapts every field to your country of residence.",
  },
  {
    n: "02",
    title: "Verify and activate",
    body: "Submit jurisdiction-specific identity documents, then activate the card tier that matches your volume.",
  },
  {
    n: "03",
    title: "Fund and transact",
    body: "Deposit through any configured gateway, then spend, transfer, stake or withdraw from a single balance.",
  },
];

function LandingPage() {
  const { brand } = useBrand();
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.08, 1.22]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const copyFade = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const cardY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const cardRotate = useTransform(scrollYProgress, [0, 1], [0, -6]);

  return (
    <MarketingLayout>
      {/* ---------- HERO ---------- */}
      <section ref={heroRef} className="relative min-h-[100svh] overflow-hidden">
        <motion.div style={{ y: bgY, scale: bgScale }} className="absolute inset-0">
          <img
            src={heroBg}
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover opacity-55"
          />
        </motion.div>
        <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,transparent,var(--background)_78%)]" />
        <div className="absolute inset-0 bg-[image:var(--gradient-emerald)] opacity-60 mix-blend-multiply" />

        <div className="relative mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-center gap-16 px-5 pb-24 pt-36 lg:flex-row lg:items-center lg:gap-10 lg:px-8">
          <motion.div style={{ y: copyY, opacity: copyFade }} className="max-w-2xl flex-1">
            <motion.span
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="inline-flex items-center gap-2 rounded-full hairline-gold bg-secondary/50 px-4 py-1.5 text-[0.7rem] uppercase tracking-[0.26em] text-gold"
            >
              <BadgeCheck className="h-3.5 w-3.5" />
              Licensed-grade infrastructure
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mt-7 text-[clamp(2.7rem,6.4vw,4.9rem)] leading-[0.98]"
            >
              The private bank
              <br />
              for the <span className="text-gilt">borderless</span> era.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-muted-foreground"
            >
              {brand.name} unifies virtual card issuing, multi-currency wallets, structured yield
              programmes and compliance into one meticulously engineered platform.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="mt-10 flex flex-wrap items-center gap-3"
            >
              <Button asChild variant="gilt" size="xl" className="shine">
                <Link to="/auth/register">
                  Open an account <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="glass" size="xl">
                <Link to="/cards">Explore card tiers</Link>
              </Button>
            </motion.div>

            <motion.dl
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1, delay: 0.45 }}
              className="mt-14 grid max-w-lg grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-4"
            >
              {STATS.map((s) => (
                <div key={s.label}>
                  <dt className="font-display text-2xl font-semibold text-gilt">{s.value}</dt>
                  <dd className="mt-1 text-[0.7rem] uppercase tracking-[0.16em] text-muted-foreground">
                    {s.label}
                  </dd>
                </div>
              ))}
            </motion.dl>
          </motion.div>

          <motion.div
            style={{ y: cardY, rotate: cardRotate }}
            initial={{ opacity: 0, scale: 0.9, rotateY: 24 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ duration: 1.1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex flex-1 justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-md">
              <div className="absolute -inset-16 rounded-full bg-gold/10 blur-3xl" />
              <motion.div
                animate={{ y: [0, -14, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
              >
                <VirtualCard tier="elite" holder="ALEXANDER REID" className="relative" />
              </motion.div>
              <motion.div
                animate={{ y: [0, 12, 0] }}
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
                className="relative -mt-16 ml-12 w-[85%] opacity-90"
              >
                <VirtualCard tier="gold" holder="ALEXANDER REID" interactive={false} />
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ---------- PILLARS ---------- */}
      <section className="relative border-t py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <Reveal>
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold">The platform</p>
            <h2 className="mt-4 max-w-2xl text-[clamp(1.9rem,3.6vw,3rem)] leading-tight">
              Every financial primitive, engineered in one ledger.
            </h2>
          </Reveal>

          <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((p, i) => (
              <Reveal key={p.title} delay={i * 0.06}>
                <div className="group h-full bg-card p-8 transition-colors hover:bg-secondary">
                  <span className="grid h-11 w-11 place-items-center rounded-xl hairline-gold bg-ink text-gold transition-transform duration-500 group-hover:-translate-y-1">
                    <p.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-6 text-lg">{p.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CARD SHOWCASE ---------- */}
      <section className="relative overflow-hidden border-t py-28">
        <img
          src={cardMacro}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--background)_10%,transparent_60%,var(--background))]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold">Card issuing</p>
            <h2 className="mt-4 text-[clamp(1.9rem,3.6vw,3rem)] leading-tight">
              Six tiers. One issuing engine.
            </h2>
            <p className="mt-5 max-w-lg leading-relaxed text-muted-foreground">
              From an entry Basic Premium card to the metal-grade World Elite, every credential is
              generated against the holder's verified identity with its own limits, fee schedule and
              spend controls.
            </p>
            <ul className="mt-8 space-y-3">
              {[
                "Deterministic card numbering tied to the account holder",
                "Freeze, unfreeze and re-issue without downtime",
                "Activation gated behind completed KYC",
                "Per-tier daily, monthly and per-transaction ceilings",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-muted-foreground">
                  <Zap className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  {item}
                </li>
              ))}
            </ul>
            <Button asChild variant="gilt" size="lg" className="mt-10 shine">
              <Link to="/cards">
                Compare all tiers <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
          </Reveal>

          <Reveal delay={0.12} className="space-y-6">
            <VirtualCard tier="world" holder="MARIA DELACROIX" />
            <div className="ml-auto w-[88%]">
              <VirtualCard tier="platinum" holder="MARIA DELACROIX" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="border-t py-28">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <Reveal>
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold">Onboarding</p>
            <h2 className="mt-4 max-w-2xl text-[clamp(1.9rem,3.6vw,3rem)] leading-tight">
              Live in three deliberate steps.
            </h2>
          </Reveal>

          <div className="mt-16 grid gap-8 lg:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.1}>
                <div className="relative h-full rounded-2xl border bg-card p-8">
                  <span className="font-display text-5xl font-semibold text-gilt opacity-70">
                    {s.n}
                  </span>
                  <h3 className="mt-6 text-lg">{s.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- SECURITY ---------- */}
      <section className="relative overflow-hidden border-t py-28">
        <img
          src={securityVault}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-[radial-gradient(90%_80%_at_70%_50%,transparent,var(--background)_75%)]" />
        <div className="relative mx-auto max-w-3xl px-5 text-center lg:px-8">
          <Reveal>
            <ShieldCheck className="mx-auto h-10 w-10 text-gold" />
            <h2 className="mt-6 text-[clamp(1.9rem,3.6vw,3rem)] leading-tight">
              Custody-grade security, without the friction.
            </h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">
              Identity documents live in an encrypted vault reachable only by their owner and
              compliance staff. Every balance movement is written to an append-only ledger with
              row-level isolation enforced at the database.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="relative overflow-hidden border-t">
        <img
          src={globalNetwork}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-[image:var(--gradient-emerald)] opacity-80" />
        <div className="relative mx-auto max-w-4xl px-5 py-28 text-center lg:px-8">
          <Reveal>
            <h2 className="text-[clamp(2rem,4.2vw,3.4rem)] leading-tight">
              Your account is ten minutes away.
            </h2>
            <p className="mx-auto mt-5 max-w-xl leading-relaxed text-muted-foreground">
              Join the operators, treasuries and founders settling value on {brand.name}.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-3">
              <Button asChild variant="gilt" size="xl" className="shine">
                <Link to="/auth/register">
                  Open an account <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="glass" size="xl">
                <Link to="/contact">Talk to sales</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </section>
    </MarketingLayout>
  );
}
