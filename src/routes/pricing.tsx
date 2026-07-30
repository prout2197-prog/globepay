import { createFileRoute } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing & Fees — Global Next Pay" },
      { name: "description", content: "Card issuing fees, deposit and withdrawal charges, and mining plan pricing across every Global Next Pay tier." },
      { property: "og:title", content: "Pricing & Fees — Global Next Pay" },
      { property: "og:description", content: "Card issuing fees, deposit and withdrawal charges, and mining plan pricing across every Global Next Pay tier." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <MarketingLayout>
      <section className="mx-auto max-w-4xl px-5 pb-28 pt-40 lg:px-8">
        <Reveal>
          <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold">Global Next Pay</p>
          <h1 className="mt-4 text-[clamp(2.2rem,4.5vw,3.4rem)] leading-tight">Transparent, tier-based pricing</h1>
          <p className="mt-6 max-w-2xl leading-relaxed text-muted-foreground">Card issuing fees, deposit and withdrawal charges, and mining plan pricing across every Global Next Pay tier.</p>
          <p className="mt-10 text-sm text-muted-foreground">
            This section is being built out in the next phase of the platform rollout.
          </p>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
