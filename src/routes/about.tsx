import { createFileRoute } from "@tanstack/react-router";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Global Next Pay" },
      { name: "description", content: "Global Next Pay is an enterprise payment infrastructure platform for operators, treasuries and founders." },
      { property: "og:title", content: "About — Global Next Pay" },
      { property: "og:description", content: "Global Next Pay is an enterprise payment infrastructure platform for operators, treasuries and founders." },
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
          <h1 className="mt-4 text-[clamp(2.2rem,4.5vw,3.4rem)] leading-tight">Built for borderless treasuries</h1>
          <p className="mt-6 max-w-2xl leading-relaxed text-muted-foreground">Global Next Pay is an enterprise payment infrastructure platform for operators, treasuries and founders.</p>
          <p className="mt-10 text-sm text-muted-foreground">
            This section is being built out in the next phase of the platform rollout.
          </p>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
