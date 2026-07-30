import { useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useOperation } from "@/components/feedback/OperationFeedback";

import { AuthShell } from "@/components/site/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Global Next Pay" },
      { name: "description", content: "Set a new password for your Global Next Pay account." },
      { property: "og:title", content: "Choose a new password — Global Next Pay" },
      { property: "og:description", content: "Set a new password for your account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const op = useOperation();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  // The recovery link puts a session in place; wait for it before allowing a change.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setReady(Boolean(data.session)));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const strength = useMemo(() => {
    let s = 0;
    if (password.length >= 8) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/\d/.test(password)) s++;
    if (/[^A-Za-z0-9]/.test(password)) s++;
    return s;
  }, [password]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (strength < 3) {
      op.notifyFailure(
        "Update password",
        "Use at least 8 characters with an uppercase letter and a number.",
      );
      return;
    }
    if (password !== confirm) {
      op.notifyFailure("Update password", "Passwords do not match.");
      return;
    }
    setBusy(true);
    await op.run({
      title: "Update password",
      success: "Your password has been updated.",
      action: async () => {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw new Error(error.message);
      },
      onAcknowledge: () => navigate({ to: "/dashboard" }),
    });
    setBusy(false);
  }

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Choose a new password"
      subtitle="Pick something strong and unique — it protects every balance on your account."
      aside="One strong password stands between the world and your treasury."
    >
      {!ready ? (
        <p className="rounded-xl border bg-card p-6 text-sm leading-relaxed text-muted-foreground">
          Open this page from the reset link in your email to continue. The link signs you in
          temporarily so you can set a new password.
        </p>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="flex gap-1.5 pt-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors duration-300",
                    i < strength ? "bg-gold" : "bg-border",
                  )}
                />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input
              id="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </div>
          <Button type="submit" variant="gilt" size="xl" disabled={busy} className="w-full shine">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Update password
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
