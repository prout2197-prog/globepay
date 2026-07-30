import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { useBrand } from "@/hooks/use-brand";

const COLUMNS = [
  {
    title: "Platform",
    links: [
      { to: "/features", label: "Payments & treasury" },
      { to: "/cards", label: "Virtual cards" },
      { to: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About us" },
      { to: "/careers", label: "Careers" },
      { to: "/faqs", label: "FAQs" },
      { to: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { to: "/legal/terms", label: "Terms of service" },
      { to: "/legal/privacy", label: "Privacy policy" },
    ],
  },
] as const;

export function SiteFooter() {
  const { brand } = useBrand();

  return (
    <footer className="border-t bg-[color:var(--ink)]">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{brand.tagline}</p>
          <p className="mt-6 text-xs text-muted-foreground">
            Demonstration environment. No real funds are held or transmitted.
          </p>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="text-[0.7rem] uppercase tracking-[0.24em] text-gold">{col.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>
            © {new Date().getFullYear()} {brand.name}. All rights reserved.
          </p>
          <p>{brand.support_email}</p>
        </div>
      </div>
    </footer>
  );
}
