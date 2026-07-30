import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MailCheck } from "lucide-react";
import { useOperation } from "@/components/feedback/OperationFeedback";

import { AuthShell } from "@/components/site/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — Global Next Pay" },
      { name: "description", content: "Request a secure password reset link for your account." },
      { property: "og:title", content: "Reset your password — Global Next Pay" },
      { property: "og:description", content: "Request a secure password reset link." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const op = useOperation();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    await op.run({
      title: "Send reset link",
      success: "Reset link sent. Check your inbox for the secure link.",
      action: async () => {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        });
        if (error) throw new Error(error.message);
      },
      onAcknowledge: () => setSent(true),
    });
    setBusy(false);
  }

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Reset your password"
      subtitle="We'll email you a secure link to choose a new password."
      aside="Account recovery, handled with the same care as your balances."
    >
      {sent ? (
        <div className="rounded-xl border bg-card p-6 text-center">
          <MailCheck className="mx-auto h-8 w-8 text-gold" />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            If an account exists for <span className="text-foreground">{email}</span>, a reset link
            is on its way. The link expires in one hour.
          </p>
          <Button asChild variant="glass" size="lg" className="mt-6 w-full">
            <Link to="/auth/login">Back to sign in</Link>
          </Button>
        </div>
      ) : (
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
          <Button type="submit" variant="gilt" size="xl" disabled={busy} className="w-full shine">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Send reset link
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Remembered it?{" "}
            <Link to="/auth/login" className="text-gold underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
