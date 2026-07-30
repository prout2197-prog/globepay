import { createFileRoute } from "@tanstack/react-router";
import { useState, useId } from "react";
import { MarketingLayout } from "@/components/site/MarketingLayout";
import { Reveal } from "@/components/motion/Reveal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { Briefcase, Heart, Rocket } from "lucide-react";

export const Route = createFileRoute("/careers")({
  head: () => ({
    meta: [
      { title: "Careers — Global Next Pay" },
      { name: "description", content: "Join Global Next Pay and build the future of borderless financial infrastructure." },
      { property: "og:title", content: "Careers — Global Next Pay" },
      { property: "og:description", content: "Join Global Next Pay and build the future of borderless financial infrastructure." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const ROLES = [
  { title: "Senior Rust Ledger Engineer", team: "Infrastructure", loc: "Remote (EU/UK)", id: "rust-eng" },
  { title: "Principal Security Architect", team: "Compliance & Sec", loc: "Remote (Global)", id: "sec-arch" },
  { title: "Lead Product Designer", team: "Design", loc: "Remote (US/Americas)", id: "prod-des" },
];

function Page() {
  const op = useOperation();
  const formNameId = useId();
  const formEmailId = useId();
  const formRoleId = useId();
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState("rust-eng");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    void op.run({
      title: "Submit application",
      success: "Thank you! Our recruitment team will review your profile shortly.",
      action: async () => {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setName("");
        setEmail("");
        setNote("");
      },
    });
    setBusy(false);
  }

  return (
    <MarketingLayout>
      {/* Hero Section */}
      <section className="relative overflow-hidden mx-auto max-w-6xl px-5 pt-36 pb-12 lg:px-8">
        <div className="absolute inset-0 -z-10 flex items-center justify-center opacity-30">
          <div className="h-[400px] w-[600px] rounded-full bg-gold/5 blur-[120px]" />
          <div className="h-[300px] w-[300px] rounded-full bg-emerald-500/10 blur-[100px]" />
        </div>

        <Reveal>
          <div className="text-center max-w-3xl mx-auto">
            <p className="text-[0.7rem] uppercase tracking-[0.3em] text-gold font-semibold">Join the Team</p>
            <h1 className="mt-4 text-[clamp(2.5rem,5.5vw,4.2rem)] font-bold leading-none tracking-tight text-foreground">
              Build the future of <span className="bg-gradient-to-r from-gold via-emerald-400 to-emerald-600 bg-clip-text text-transparent">global money</span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              We are building a unified ledger to power borderless digital commerce. Come write the next generation of financial operations.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Culture & Benefits */}
      <section className="mx-auto max-w-6xl px-5 py-12 lg:px-8 grid md:grid-cols-3 gap-6">
        <Reveal>
          <div className="surface-glass rounded-2xl border border-border/80 p-6">
            <Rocket className="h-6 w-6 text-gold" />
            <h3 className="text-base font-semibold text-white mt-4">Deep Autonomy</h3>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              We operate in highly autonomous, focused cells. You own your roadmap, your architecture, and your execution.
            </p>
          </div>
        </Reveal>

        <Reveal>
          <div className="surface-glass rounded-2xl border border-border/80 p-6">
            <Heart className="h-6 w-6 text-emerald-400" />
            <h3 className="text-base font-semibold text-white mt-4">Premium Health & Life</h3>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Comprehensive global healthcare coverage, mental health support, and unlimited paid wellness days for your peace of mind.
            </p>
          </div>
        </Reveal>

        <Reveal>
          <div className="surface-glass rounded-2xl border border-border/80 p-6">
            <Briefcase className="h-6 w-6 text-white" />
            <h3 className="text-base font-semibold text-white mt-4">Global Remote First</h3>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Work from anywhere. We support home office setups, supply high-end equipment, and offer coworking stipends globally.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Open Roles & Form */}
      <section className="mx-auto max-w-6xl px-5 py-16 lg:px-8 grid md:grid-cols-2 gap-12 border-t border-border/40">
        {/* Job Listings */}
        <Reveal>
          <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight text-white">Current Openings</h2>
            <p className="text-sm text-muted-foreground">Find your next challenge. We're actively looking for talent in ledger systems and product design.</p>
            <div className="space-y-4 mt-6">
              {ROLES.map((role) => (
                <div
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    selectedRole === role.id ? "border-gold bg-gold/5" : "border-border/60 hover:border-border"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <h3 className="text-sm font-semibold text-white">{role.title}</h3>
                    <span className="text-[10px] text-gold uppercase tracking-wider font-semibold">{role.team}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{role.loc}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Application Form */}
        <Reveal>
          <div className="p-6 border border-border/60 surface-glass rounded-3xl">
            <h3 className="text-base font-semibold text-white">Submit General Application</h3>
            <p className="text-xs text-muted-foreground mt-1">Select a role and upload your interest details.</p>

            <form onSubmit={onSubmit} className="space-y-4 mt-6">
              <div className="space-y-1.5">
                <Label htmlFor={formNameId}>Full Name</Label>
                <Input
                  id={formNameId}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={formEmailId}>Email Address</Label>
                <Input
                  id={formEmailId}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={formRoleId}>Applying For</Label>
                <select
                  id={formRoleId}
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-black/40 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-white"
                >
                  {ROLES.map((role) => (
                    <option key={role.id} value={role.id} className="bg-neutral-900 text-white">
                      {role.title} ({role.team})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cover-note">Cover Note</Label>
                <textarea
                  id="cover-note"
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tell us why you want to build at GNP..."
                  className="flex w-full rounded-md border border-input bg-black/40 px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold disabled:cursor-not-allowed disabled:opacity-50 text-white resize-none"
                />
              </div>

              <Button type="submit" variant="gilt" disabled={busy} className="w-full mt-2">
                Submit Application
              </Button>
            </form>
          </div>
        </Reveal>
      </section>
    </MarketingLayout>
  );
}
