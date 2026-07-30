## Goal

Import `prout2197-prog/globepay` into this project, stand it up on a fresh Lovable Cloud backend with seed data, then finish and enhance the product: user management, send/request money, card generator, KYC, admin queues, gateway builder, card tiers, mining, site settings, and a lucky wheel.

## Step 1 — Import the code

Download the repo at `main` and copy everything except git metadata: `src/` (routes, components, lib, hooks, integrations, assets), `supabase/migrations`, `public/`, `components.json`, and the extra dependencies from its `package.json`. `src/routeTree.gen.ts` regenerates automatically; this project's placeholder `src/routes/index.tsx` is replaced by the GlobePay landing page.

## Step 2 — Fresh Cloud backend

Enable Lovable Cloud and replay the repo's 7 migrations (profiles, `user_roles` + `has_role()`, kyc_submissions, site_settings, plus the wallet/transaction/card/mining/gateway tables), verifying GRANTs and RLS on every public table. Add a private KYC/proof-of-payment storage bucket. Enable email/password + Google sign-in.

Seed via migration INSERTs: site settings (Global Next Pay / USD), card tiers, mining plans, sample manual gateways (one bank, one crypto), and lucky-wheel prize segments — so every screen has data on first load. Old accounts and balances don't transfer; you sign up fresh and I grant your first account the `admin` role.

## Step 3 — Audit

Run the app signed-in end to end, screen by screen, and produce a defect list before fixing. Everything below then gets built or repaired against that list.

## Step 4 — User money features

- **Send money** — transfer to another user by email/account tag, recipient lookup + confirmation step, fee applied from site settings, balance and card-activation checks, both sides see the transaction.
- **Request money** — create a request to another user, requester/recipient inboxes, accept (debits and credits atomically) or decline, notifications and status history.
- **Card generator** — issue a virtual card from a tier: generated number/expiry/CVV, premium card art with the holder's name, tier limits and pricing charged from the wallet, freeze/unfreeze and reveal-details flow.
- **Deposit** — gateway list driven by admin config, dynamic fields (bank details vs crypto address + QR + copy), proof-of-payment upload, request enters the admin queue, approval credits the wallet.
- **Withdraw** — payout method entry, balance and locked-funds checks, request queue, approval debits / rejection refunds.
- **KYC** — document upload to the private bucket, country-aware required documents, submission server function, status on the dashboard progression rail, resubmission after rejection.
- **Mining** — buy a plan, active contract with accrual, payout to wallet, history.
- **Lucky wheel** — spin page with animated wheel, admin-configured prize segments and weights, daily/earned spin limits, prizes credited to the wallet with a transaction record, spin history. Server-side draw only — the client never decides the outcome.

## Step 5 — Admin console

- **User management** — searchable list, per-user detail (profile, KYC, wallet, cards, transactions, spins), balance adjustment with audit trail, suspend/enable, role grants.
- **Queues** — deposits, withdrawals, KYC, and money requests with approve/reject + notes; each action performs the matching ledger movement.
- **Gateway builder** — create/edit manual gateways: type (bank vs crypto), custom field definitions, QR/address, instructions, enable/disable, ordering.
- **Card tiers** — CRUD for name, price, limits, perks, art style, active flag.
- **Mining plans** — CRUD for price, rate, duration, active flag.
- **Lucky wheel config** — segments, prize values, weights, spin cost/limits.
- **Site settings** — brand, currency, logo, signup bonus, fees, referral/bonus config.

## Technical notes

- Every admin server function verifies the caller server-side with `has_role('admin')` before touching `supabaseAdmin`; never from client state.
- Money in integer cents; every balance change goes through a server function writing a ledger row — no client-side balance writes. Transfers/approvals use a single SQL function so debit and credit can't half-apply.
- New tables get explicit GRANTs and owner-scoped RLS, with admin access via `has_role`.
- Protected pages under the managed `_authenticated` gate; marketing routes keep SSR and their own `head()` metadata.
- Keep the Emerald Prestige token set — no hardcoded colors.

## Sequencing

Steps 1–3 first, then I report the defect list and work Step 4 and Step 5 in reviewable batches (money movement → cards/KYC → admin queues/builders → lucky wheel and polish).
