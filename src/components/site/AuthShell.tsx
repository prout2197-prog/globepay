import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Logo } from "./Logo";
import { useBrand } from "@/hooks/use-brand";
import securityVault from "@/assets/security-vault.jpg";

/** Split-screen shell used by sign-in and registration. */
export function AuthShell({
  children,
  eyebrow,
  title,
  subtitle,
  aside,
}: {
  children: ReactNode;
  eyebrow: string;
  title: string;
  subtitle: string;
  aside?: ReactNode;
}) {
  const { brand } = useBrand();

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden lg:block">
        <img src={securityVault} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-[image:var(--gradient-emerald)] opacity-90" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/" aria-label="Home">
            <Logo />
          </Link>
          <div>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              className="max-w-md text-[clamp(1.8rem,2.6vw,2.6rem)] leading-tight"
            >
              {aside ?? "A private bank experience, engineered for the borderless era."}
            </motion.h2>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {brand.tagline}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Demonstration environment — no real funds are held or transmitted.
          </p>
        </div>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col bg-background">
        <div className="flex items-center justify-between border-b px-6 py-5 lg:hidden">
          <Link to="/" aria-label="Home">
            <Logo />
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
          <div className="w-full max-w-md">
            <p className="text-[0.68rem] uppercase tracking-[0.3em] text-gold">{eyebrow}</p>
            <h1 className="mt-3 text-[clamp(1.7rem,3vw,2.3rem)] leading-tight">{title}</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
            <div className="mt-9">{children}</div>
          </div>
        </div>
      </main>
    </div>
  );
}
