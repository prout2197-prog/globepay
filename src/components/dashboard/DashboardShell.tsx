import { useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeftRight,
  BadgeCheck,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Pickaxe,
  Receipt,
  Settings,
  Sparkles,
  HandCoins,
  Wallet,
  X,
} from "lucide-react";

import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useOperation } from "@/components/feedback/OperationFeedback";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/dashboard/cards", label: "Cards", icon: CreditCard },
  { to: "/dashboard/deposit", label: "Deposit", icon: Wallet },
  { to: "/dashboard/withdraw", label: "Withdraw", icon: ArrowLeftRight },
  { to: "/dashboard/transfer", label: "Transfer", icon: ArrowLeftRight },
  { to: "/dashboard/requests", label: "Requests", icon: HandCoins },
  { to: "/dashboard/wheel", label: "Lucky wheel", icon: Sparkles },
  { to: "/dashboard/mining", label: "Mining", icon: Pickaxe },
  { to: "/dashboard/transactions", label: "Transactions", icon: Receipt },
  { to: "/dashboard/kyc", label: "Verification", icon: BadgeCheck },
  { to: "/dashboard/settings", label: "Settings", icon: Settings },
] as const;

export function DashboardShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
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
    <div className="flex h-full flex-col gap-2 p-5">
      <Link to="/" className="mb-6 inline-flex" aria-label="Home">
        <Logo />
      </Link>
      <nav className="flex flex-1 flex-col gap-1">
        {NAV.map((item) => {
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors",
                active
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <item.icon className={cn("h-4 w-4", active && "text-gold")} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <Button variant="ghost" size="lg" className="justify-start gap-3" onClick={signOut}>
        <LogOut className="h-4 w-4" />
        Sign out
      </Button>
    </div>
  );

  return (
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
          <button
            className="lg:hidden"
            aria-label="Open menu"
            onClick={() => setOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight">{title}</h1>
            {subtitle && (
              <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
            )}
          </div>
        </header>
        <main className="px-5 pb-20 pt-8 lg:px-10">{children}</main>
      </div>
    </div>
  );
}
