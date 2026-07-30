import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAuth } from "@/components/dashboard/RequireAuth";

export const Route = createFileRoute("/dashboard/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Global Next Pay" },
      { name: "description", content: "Profile, security and notification preferences." },
      { property: "og:title", content: "Settings — Global Next Pay" },
      { property: "og:description", content: "Profile, security and notification preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <DashboardShell title="Settings" subtitle="Profile, security and notification preferences.">
        <div className="rounded-3xl border bg-card p-10 text-center">
          <p className="text-[0.68rem] uppercase tracking-[0.28em] text-gold">Coming next</p>
          <h2 className="mt-4 text-xl tracking-tight">Settings</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Profile, security and notification preferences. This module is being wired up in the next build phase.
          </p>
        </div>
      </DashboardShell>
    </RequireAuth>
  ),
});
