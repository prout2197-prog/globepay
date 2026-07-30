import { useState } from "react";
import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { useOperation } from "@/components/feedback/OperationFeedback";

import { AuthShell } from "@/components/site/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleButton } from "@/components/site/GoogleButton";
import { supabase } from "@/integrations/supabase/client";

const searchSchema = z.object({
  redirect: z.string().optional(),
});

export const Route = createFileRoute("/auth/login")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Sign in — Global Next Pay" },
      {
        name: "description",
        content: "Access your Global Next Pay wallets, virtual cards and treasury dashboard.",
      },
      { property: "og:title", content: "Sign in — Global Next Pay" },
      { property: "og:description", content: "Access your wallets, virtual cards and treasury dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

/** Only same-origin relative paths may be used as a post-login destination. */
function safePath(value?: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  return value;
}

function LoginPage() {
  const navigate = useNavigate();
  const op = useOperation();
  const search = useSearch({ from: "/auth/login" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await op.run({
      title: "Sign in",
      success: "You are signed in. Continue to your dashboard.",
      action: async () => {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw new Error(error.message);
      },
      onAcknowledge: () => navigate({ to: safePath(search.redirect) }),
    });
    setBusy(false);
  }

  return (
    <AuthShell
      eyebrow="Account access"
      title="Sign in to your account"
      subtitle="Enter your credentials to reach your wallets, cards and treasury tools."
      aside="Your balances, cards and payouts — exactly where you left them."
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              to="/auth/forgot-password"
              className="text-xs text-gold underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />
        </div>

        <Button type="submit" variant="gilt" size="xl" disabled={busy} className="w-full shine">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      <div className="my-7 flex items-center gap-4">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[0.68rem] uppercase tracking-[0.24em] text-muted-foreground">or</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleButton label="Continue with Google" />

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <Link to="/auth/register" className="text-gold underline-offset-4 hover:underline">
          Open an account
        </Link>
      </p>
    </AuthShell>
  );
}
