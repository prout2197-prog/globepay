# Global Next Pay — Phase 1: Landing, Guest Pages & Enterprise Auth

Building the public face and the account-creation spine first, on a real backend, so later phases (dashboard, card system, admin panel) plug straight in.

## Design system

Emerald Prestige, locked as the project's token set:
- Deep emerald `#064e3b` → `#0d7a5f` gradients, champagne gold `#c9a84c` accents, warm ivory `#f5f0e0` surfaces, near-black depth layers.
- Typography: Urbanist/Epilogue-style geometric headings with a refined body face; tight tracking on display sizes.
- Motion: Framer Motion throughout — scroll-linked parallax, staggered reveals, magnetic buttons, spring-based card tilt. Restrained, expensive-feeling, never bouncy.
- shadcn components restyled through variants (no default shadcn look), all colors as semantic tokens in `src/styles.css`.

## What gets built

### 1. Landing page (`/`)
- Hero: layered 3D depth scene — a tilted, gold-edged virtual card floating over an emerald gradient with animated light sweep, glow, and subtle grain; parallax on scroll and pointer.
- Trust band, feature grid (global payouts, virtual cards, crypto rails, mining plans, business loans), animated stats counters, card-tier showcase carousel, security/compliance section, FAQ accordion, CTA band, full footer.
- Backgrounds and section imagery via generated premium imagery (abstract finance, city-night, card macro), stored as app assets.

### 2. Guest pages
`/about`, `/features`, `/cards`, `/pricing`, `/security`, `/contact`, `/legal/terms`, `/legal/privacy` — each its own route with its own SEO metadata, sharing a glass-morphic sticky nav and footer.

### 3. Enterprise registration flow (`/auth/register`)
Multi-step animated wizard with progress rail:
1. **Account type** — Personal / Corporate (animated selector).
2. **Country** — drives which KYC/profile fields appear later.
3. **Identity** — name, DOB, phone with country dialing code, corporate fields (company name, reg. no., incorporation date) when Corporate.
4. **Credentials** — email, strong-password meter, confirm.
5. **Verify** — email confirmation, then landing in the account area.

Country-aware validation: a config map defines per-country ID document types, tax/ID number labels and regex, address format, and phone rules. Zod schemas built dynamically from that map, validated client- and server-side.

### 4. Login & recovery
`/auth/login` with animated split-screen layout, `/auth/forgot-password`, `/auth/reset-password`, email verification landing. Session-aware header (Sign in → account menu). Google sign-in alongside email/password.

### 5. Backend foundation (Lovable Cloud)
Tables created now so later phases build on them:
- `profiles` — identity, account type, country, phone, corporate details; auto-created on signup via trigger.
- `user_roles` + `app_role` enum + `has_role()` security-definer function (roles never on profiles).
- `kyc_submissions` — status, country, document metadata, review notes (form UI lands in Phase 2).
- `site_settings` — brand name, currency, logo, signup bonus, fee config; seeded with "Global Next Pay" / USD so admin can change it later, and read by the landing/header.
All with explicit GRANTs, RLS enabled, and owner-scoped policies. Private storage bucket for KYC documents.

### 6. Gated account shell
`/dashboard` under an authenticated layout showing a welcome state plus the mandated progression rail: **Verify email → Complete KYC → Activate card → Unlock wallet operations**. Deposit/withdraw/transfer entries render locked until card activation, enforcing the rule from the start (real screens arrive in Phase 2).

## Technical notes
- TanStack Start routes; protected pages under `_authenticated/`, all public/guest pages top-level with SSR and per-route `head()`.
- Signup profile/KYC writes go through `createServerFn` with `requireSupabaseAuth`; country rules validated server-side, never trusted from the client.
- Brand name and currency read from `site_settings`, not hardcoded, so the future admin settings panel controls them.
- Roles table + `has_role()` in place now so the admin panel gate is a one-line addition later.

## Follow-up phases (planned, not built yet)
- **Phase 2** — User dashboard: wallet, virtual card generator with random premium card art + user name, deposit/withdraw with dynamic manual-gateway forms, wallet transfer, KYC submission, mining plans, transactions.
- **Phase 3** — Admin panel: user management and impersonation-style viewers, card tiers with prices/features, mining plans, deposit/withdrawal/KYC queues, dynamic gateway builder (bank fields vs crypto QR + copyable address), site config, bonuses and fees.
