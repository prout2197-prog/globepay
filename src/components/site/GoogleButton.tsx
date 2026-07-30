import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function GoogleButton({ label = "Continue with Google" }: { label?: string }) {
  const [busy, setBusy] = useState(false);
  const op = useOperation();

  async function onClick() {
    setBusy(true);
    const outcome = await op.run({
      title: "Google sign-in",
      success: "Redirecting to Google...",
      action: async () => {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: `${window.location.origin}/dashboard`,
          },
        });
        if (error) {
          throw new Error(error.message);
        }
        if (data?.url) {
          window.location.assign(data.url);
          return { redirected: true };
        }
        return { redirected: false };
      },
      onAcknowledge: () => {},
    });
    setBusy(false);
    if (outcome?.redirected) return;
  }

  return (
    <Button
      type="button"
      variant="glass"
      size="xl"
      onClick={onClick}
      disabled={busy}
      className="w-full"
    >
      {busy ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6.1S8.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.6 6.7 2.6 12S6.8 21.5 12 21.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.06-1.1-.15-1.6H12Z"
          />
        </svg>
      )}
      {label}
    </Button>
  );
}
