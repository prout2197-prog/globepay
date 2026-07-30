import { createFileRoute } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Global Next Pay" },
      { name: "description", content: "Learn about Global Next Pay's mission, values, and borderless payment infrastructure." },
      { property: "og:title", content: "About — Global Next Pay" },
      { property: "og:description", content: "Learn about Global Next Pay's mission, values, and borderless payment infrastructure." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <MarketingLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden mx-auto max-w-6xl px-5 pt-36 pb-12 lg:px-8">
        <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-30">
          <div className="h-[400px] w-[600px] rounded-full bg-gold/10 blur-[120px]" />
          <div className="h-[300px] w-[300px] rounded-full bg-emerald-500/5 blur-[100px]" />
        </div>

        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold font-semibold">Our Mission</p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4.2rem)] font-bold leading-none tracking-tight text-foreground">
              Built for borderless <span className="bg-gradient-to-r from-gold via-emerald-400 to-emerald-600 bg-clip-text text-transparent">treasuries</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              Global Next Pay is an enterprise payment infrastructure platform built to eliminate cross-border friction, enabling operators, treasuries, and founders to scale globally.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Stats Section */}
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8">
        <Reveal>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-8 rounded-3xl border border-border/80 surface-glass backdrop-blur-xl">
            <div className="text-center">
              <div className="text-3xl lg:text-4xl font-extrabold text-gold">$12B+</div>
              <div className="text-xs text-muted-foreground mt-1">Processed Volume</div>
            </div>
            <div className="text-center border-l border-border/50">
              <div className="text-3xl lg:text-4xl font-extrabold text-white">180+</div>
              <div className="text-xs text-muted-foreground mt-1">Countries Supported</div>
            </div>
            <div className="text-center border-l border-border/50">
              <div className="text-3xl lg:text-4xl font-extrabold text-white">99.99%</div>
              <div className="text-xs text-muted-foreground mt-1">System Uptime</div>
            </div>
            <div className="text-center border-l border-border/50">
              <div className="text-3xl lg:text-4xl font-extrabold text-emerald-400">1.2M+</div>
              <div className="text-xs text-muted-foreground mt-1">Active Cards Issued</div>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Story & Values */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8 grid md:grid-cols-2 gap-12 items-center">
        <Reveal>
          <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">The Next Gen Payment Infrastructure</h2>
            <p className="text-muted-foreground leading-relaxed">
              Founded in 2024, Global Next Pay was created to solve a persistent issue in digital commerce: the lack of localized, high-speed, cost-effective payment channels for growing enterprises.
            </p>
            <p className="text-muted-foreground leading-relaxed">
              By combining robust multi-currency ledger engines, localized banking rails, and automated compliance guards, we empower companies to establish instant virtual card systems and execute massive international payouts seamlessly.
            </p>
          </div>
        </Reveal>

        <Reveal>
          <div className="space-y-6 bg-black/40 border border-border/60 p-8 rounded-3xl">
            <h3 className="text-lg font-semibold text-gold">Our Core Values</h3>
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-semibold text-white">Security First</h4>
                <p className="text-xs text-muted-foreground mt-1">Every transaction is protected by advanced cryptographic guards and automated fraud monitoring engines.</p>
              </div>
              <div className="border-t border-border/40 pt-4">
                <h4 className="text-sm font-semibold text-white">Velocity Always</h4>
                <p className="text-xs text-muted-foreground mt-1">We believe payments should settle instantly, enabling your capital to work as fast as your business operates.</p>
              </div>
              <div className="border-t border-border/40 pt-4">
                <h4 className="text-sm font-semibold text-white">Radical Compliance</h4>
                <p className="text-xs text-muted-foreground mt-1">Built-in country-aware KYC and AML mechanisms keep your operations protected and completely audit-ready.</p>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
