import { createFileRoute } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Platform Features — Global Next Pay" },
      { name: "description", content: "Explore the payment corridors, wallet ledger, card issuing engine and compliance tooling behind Global Next Pay." },
      { property: "og:title", content: "Platform Features — Global Next Pay" },
      { property: "og:description", content: "Explore the payment corridors, wallet ledger, card issuing engine and compliance tooling behind Global Next Pay." },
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
          <h1 className="mt-4 text-[clamp(2.2rem,4.5vw,3.4rem)] leading-tight">Payments, treasury and yield in one ledger</h1>
          <p className="mt-6 max-w-2xl leading-relaxed text-muted-foreground">Explore the payment corridors, wallet ledger, card issuing engine and compliance tooling behind Global Next Pay.</p>
          <p className="mt-10 text-sm text-muted-foreground">
            This section is being built out in the next phase of the platform rollout.
          </p>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
