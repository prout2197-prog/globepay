import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import {
  Banknote,
  BadgeCheck,
  CreditCard,
  Gauge,
  Landmark,
  Loader2,
  LogOut,
  Menu,
  Pickaxe,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react";

import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { RequireAuth } from "@/components/dashboard/RequireAuth";
import { claimAdminRole, getAdminContext } from "@/lib/admin.functions";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/admin", label: "Console", icon: Gauge },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/transactions", label: "Money queue", icon: Banknote },
  { to: "/admin/kyc", label: "Verification", icon: BadgeCheck },
  { to: "/admin/gateways", label: "Gateways", icon: Landmark },
  { to: "/admin/cards", label: "Card tiers", icon: CreditCard },
  { to: "/admin/mining", label: "Mining plans", icon: Pickaxe },
  { to: "/admin/wheel", label: "Lucky wheel", icon: Sparkles },
  { to: "/admin/settings", label: "Site settings", icon: Settings },
] as const;

function AdminGate({ children }: { children: ReactNode }) {
  const op = useOperation();
  const query = useQuery({ queryKey: ["admin-context"], queryFn: () => getAdminContext() });

  if (query.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-gold" />
      </div>
    );
  }

  if (!query.data?.isAdmin) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="surface-glass w-full max-w-md rounded-3xl border p-8 text-center"
        >
          <ShieldCheck className="mx-auto h-9 w-9 text-gold" />
          <h1 className="mt-4 text-xl font-semibold tracking-tight">Administrator console</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {query.data?.adminExists
              ? "This area is restricted to administrators of the platform."
              : "No administrator has been assigned yet. Claim ownership of this workspace to continue."}
          </p>
          <div className="mt-6 flex flex-col gap-2">
            {!query.data?.adminExists && (
              <Button
                onClick={() =>
                  op.run({
                    title: "Claim administrator access",
                    success: "You are now the workspace administrator.",
                    action: async () => claimAdminRole(),
                    onAcknowledge: () => query.refetch(),
                  })
                }
              >
                Claim admin access
              </Button>
            )}
            <Button asChild variant="ghost">
              <Link to="/dashboard">Back to dashboard</Link>
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  return <>{children}</>;
}

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const op = useOperation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  async function signOut() {
    await op.run({
      title: "Sign out",
      success: "You have been signed out securely.",
      action: async () => {
        const { error } = await supabase.auth.signOut();
        if (error) throw new Error(error.message);
      },
      onAcknowledge: () => navigate({ to: "/" }),
    });
  }

  const sidebar = (
    <div className="flex h-full flex-col gap-2 p-5" role="navigation" aria-label="Administrative Navigation">
      <Link to="/" className="mb-1 inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold rounded-lg" aria-label="Global Next Pay Home">
        <Logo />
      </Link>
      <p className="mb-5 text-[11px] uppercase tracking-[0.22em] text-gold font-medium">Admin console</p>
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              aria-label={`Go to ${item.label}`}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
                active
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <item.icon className={cn("h-4 w-4", active && "text-gold")} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Button asChild variant="ghost" size="lg" className="justify-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold">
        <Link to="/dashboard" aria-label="Go to User Dashboard">
          <Gauge className="h-4 w-4" aria-hidden="true" />
          User dashboard
        </Link>
      </Button>
      <Button variant="ghost" size="lg" className="justify-start gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold" onClick={signOut} aria-label="Sign Out">
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </Button>
    </div>
  );

  return (
    <RequireAuth>
      <AdminGate>
        <div className="min-h-screen bg-background">
          <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r bg-card/40 backdrop-blur-xl lg:block">
            {sidebar}
          </aside>

          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 lg:hidden"
              >
                <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setOpen(false)} />
                <motion.div
                  initial={{ x: -280 }}
                  animate={{ x: 0 }}
                  exit={{ x: -280 }}
                  transition={{ type: "spring", stiffness: 320, damping: 34 }}
                  className="absolute inset-y-0 left-0 w-72 border-r bg-card"
                >
                  <button
                    onClick={() => setOpen(false)}
                    aria-label="Close menu"
                    className="absolute right-4 top-5 text-muted-foreground"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  {sidebar}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="lg:pl-64">
            <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/70 px-5 backdrop-blur-xl lg:px-10">
              <button className="lg:hidden" aria-label="Open menu" onClick={() => setOpen(true)}>
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-base font-semibold tracking-tight">{title}</h1>
                {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
              </div>
              {actions}
            </header>
            <main className="px-5 pb-20 pt-8 lg:px-10">{children}</main>
          </div>
        </div>
      </AdminGate>
    </RequireAuth>
  );
}
