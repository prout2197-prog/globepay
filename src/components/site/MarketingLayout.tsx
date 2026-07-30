import { useState, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { siteSettingsQuery } from "@/lib/settings.functions";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { Button } from "@/components/ui/button";

export function MarketingLayout({ children }: { children: ReactNode }) {
  const settings = useQuery(siteSettingsQuery());
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    if (settings.data?.cookies?.consent_enabled) {
      const consent = localStorage.getItem("gnp_cookie_consent");
      if (!consent) {
        setShowBanner(true);
      }
    }
  }, [settings.data]);

  function accept() {
    localStorage.setItem("gnp_cookie_consent", "accepted");
    setShowBanner(false);
  }

  function decline() {
    localStorage.setItem("gnp_cookie_consent", "declined");
    setShowBanner(false);
  }

  return (
    <div className="min-h-screen bg-background relative">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />

      {showBanner && (
        <div className="fixed bottom-6 left-6 right-6 md:left-auto md:right-6 md:max-w-md z-50 animate-in fade-in slide-in-from-bottom-6 duration-300">
          <div className="surface-glass rounded-2xl border border-border/80 p-5 shadow-2xl backdrop-blur-xl">
            <h3 className="text-sm font-semibold text-foreground">Cookie Consent</h3>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              We use cookies to optimize payments processing, secure accounts, and support reward features. By clicking "Accept", you agree to our cookie policies.
              {settings.data?.cookies?.privacy_policy_url && (
                <a
                  href={settings.data.cookies.privacy_policy_url}
                  className="ml-1 text-gold hover:underline font-medium"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read Privacy Policy.
                </a>
              )}
            </p>
            <div className="mt-4 flex items-center justify-end gap-2.5">
              <Button variant="ghost" size="sm" className="text-xs" onClick={decline}>
                Decline
              </Button>
              <Button variant="gilt" size="sm" className="text-xs px-4" onClick={accept}>
                Accept
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
