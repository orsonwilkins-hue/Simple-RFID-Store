# Plan: Simple RFID Customer Storefront & Account Portal

> Status: **Strategic + phased plan** synthesized from the quote-tool codebase and the Google
> Drive docs. **No code yet.** The first build deliverable is a **clickable prototype with
> Stripe test keys + test data** that the team can play with.

## In plain terms — what we're building

A **web store + account area for customers** (its own website/app, separate from the quote
tool), where existing and new customers can:
- **Reorder** labels/ribbons fast (one-click from past orders).
- **Subscribe** to consumables so they ship automatically.
- **Pay** with Stripe (ACH, card, or wire).
- **Manage their account**: see orders, download invoices, manage subscriptions.

Behind the scenes it plugs into the same tools the quote tool already uses (Stripe, Shippo,
QuickBooks, SimpleRFID, CRM), and **every order — from the store OR the quote tool — lands in
the one fulfillment dashboard we already have**, so your team fulfills everything in one place.

## Decisions locked with the user

| Decision | Choice |
|---|---|
| **Platform** | **Standalone custom build** (NOT Base44). The quote-tool Base44 functions are a *reference blueprint* — we port the logic into our own code. |
| **Stack** | **Next.js full-stack (TypeScript)** in a **Docker container** — portable to any host. |
| **Hosting / secrets** | **Vendor-neutral, 12-factor.** Secrets via env vars behind one secrets module (local `.env` in dev; Vercel/AWS/Doppler/Vault in prod). No lock-in. |
| **Database** | **Managed Postgres via Prisma**, standard features only — move it anywhere by swapping `DATABASE_URL`. |
| **Login (v1)** | **Normal store login** (email/password). **No SSO yet** — built behind a swappable auth layer so **SimpleRFID SSO** drops in later. On login, link the user to their Stripe customer + SimpleRFID account. |
| **Fulfillment** | **REUSE the existing quote-tool fulfillment dashboard / order flow.** Storefront orders feed into the same queue and follow the same accept→pack→label→ship process. Do **not** rebuild it. |
| **Catalog source of truth** | **Stripe** (port `getStripeProducts` pattern). QBO stays accounting-only. |
| **Payments** | **Stripe only.** ACH (default), card (+3% surcharge line), wire/international, saved cards (tokenized), recurring billing, Net-terms via Stripe Invoices. |
| **Cancellation** | **Consumable** subscriptions: customer can self-toggle auto-renew **and** cancel themselves. **SaaS / software / location** subscriptions: **must call us to cancel** (no self-serve cancel button). |
| **v1 scope** | Clickable prototype → reorder + one-click reorder → Stripe checkout → account portal → consumable subscriptions → orders into existing fulfillment. |

## Phased rollout (plain English — what you'll see at each step)

**Phase 1 — Clickable playground (test data + Stripe test mode).** *Goal: something you can
click through and feel.*
- A real-looking store: browse a handful of sample products, add to cart, go to checkout, see an
  account page with fake orders.
- Checkout wired to **Stripe TEST mode** — run pretend purchases with Stripe test cards, **no
  real money**.
- A simple test login. QuickBooks/Shippo/SimpleRFID are **stubbed or test-only** for now.
- *You'll see:* working screens, a real (test) Stripe checkout, end-to-end clickable flow.

**Phase 2 — Real reorder + one fulfillment queue.**
- Real product catalog from Stripe (test), real shipping rates/labels from **Shippo (test)**.
- **One-Click Reorder** and reorder-first landing.
- Orders **flow into the existing fulfillment dashboard** so Ops fulfills store orders the same
  way as quote-tool orders. Confirmation + tracking emails.
- *You'll see:* a real order you place in the store show up in your current fulfillment dashboard.

**Phase 3 — Money, books & accounts.**
- **QuickBooks** invoices/sales receipts (sandbox), **tax-compliant downloadable invoices**.
- **Saved payment methods** (Stripe tokens), **consumable subscriptions** (auto-renew toggle +
  self-cancel), **account portal** (order history, invoices, subscriptions), **multi-user
  business accounts** with roles (admin/buyer/technician).
- SimpleRFID account provisioning / add-location via the existing functions.

**Phase 4 — SaaS subscription management + go-live polish.**
- Manage SaaS subscriptions (add location, upgrade) — **cancel = call us**. Tiered plans,
  billing/payment-method management. Reliability layer (event log + one-click retries). Flip
  Stripe to **live mode**.

**Phase 5+ — Growth features** (sequenced from your 24-feature list): advanced search/filter,
upsell/cross-sell, bundles, promo/discount engine, smart reorder suggestions (media-usage bars),
robust analytics/reporting, quote-request, help-me-choose, B2B PO/Net terms, live inventory,
setup guides/videos, live chat, "act as customer" support mode. **Advanced/later:** hardware
trade-in/buyback, multi-currency/localization, free-trial SaaS signup, and **SimpleRFID SSO**
(swapped in to replace the normal login).

## What the front end and back end look like

- **Front end (what customers see):** a clean, modern web store + account dashboard. Pages:
  Home/Reorder (big buttons for their usual labels), Products, Product detail, Cart, Checkout,
  and Account (Orders, Invoices, Subscriptions, Users). Think "simple online store + a billing
  dashboard." Built with React (Next.js) + Tailwind + shadcn/Radix components (same UI toolkit
  as the quote tool, so it looks consistent and is fast to build).
- **Back end (two parts):**
  1. **The fulfillment dashboard your team uses** — the **existing** one, now fed by both the
     quote tool and the store.
  2. **The invisible engine** — server code that talks to Stripe (charges), Shippo (shipping),
     QuickBooks (accounting), SimpleRFID (accounts), CRM. Customers never see this; it's where
     all the secret API keys live, safely server-side.

## Design / UX approach

- **Visual direction (locked):** **Shopify-style store** for browsing/checkout + **Stripe-billing-style
  dashboard** for the account area, dressed in the **SimpleRFID brand** (logo, colors, fonts).
  Familiar, trustworthy, modern.
- **Build:** Tailwind + shadcn/Radix components (same toolkit as the quote tool). Process:
  wireframes → clickable Phase-1 prototype → refine from feedback.
- **Design references:** the user uses **refero.design** (a UI-screenshot inspiration library)
  to pick reference screens. It is a subscription/JS site and **not accessible as a tool here**,
  so the workflow is: user saves references on refero.design → pastes screenshots/links → we
  design our store + portal pages to match them in SimpleRFID brand. (Connected design MCPs are
  only Canva and Adobe Express/Firefly, for graphics — not UI browsing.)

## Security (first-class)

- Secrets **server-side only**, never in the browser bundle (CI-enforced); one secrets module so
  the backend can be swapped (Vercel/AWS/Doppler/Vault) with no code change.
- **Stripe Elements/Checkout** so raw card numbers never touch our servers (stays out of PCI
  scope); we store only Stripe tokens/customer ids.
- **Signature-verified** Stripe/Shippo webhooks; idempotency keys to prevent double-processing.
- **Server-enforced permissions** (roles/grants) on every mutating request.
- Postgres **encryption at rest**, TLS in transit, least-privilege DB user, encrypted OAuth
  tokens; structured audit logs with secret redaction.
- Dependency pinning, `npm audit`/Dependabot, repo secret scanning.

## Reuse: the quote tool as a blueprint (port logic, not runtime)

- Stripe — `base44/functions/{getStripeProducts,createPaymentIntent,createCheckout,handleStripeWebhook}/entry.ts`; UI `src/components/configurator/stripeProductsLoader.jsx`.
- Shippo — `base44/functions/{getShippingRates,createShippoOrder,purchaseShippingLabel,handleShippoWebhook,printPackingSlip}/entry.ts`; UI `src/components/ShippingRatesSelector.jsx`.
- QuickBooks — `base44/functions/{quickbooksAuth,quickbooksSync}/entry.ts`.
- SimpleRFID — `base44/functions/{provisionSimpleRfidAccount,cloneLocationSetup,setSimpleRfidInternalIds}/entry.ts`.
- CRM — `createGHLContact/Deal`, `upsertGHLLocation`, `syncHubspot`.
- **Fulfillment (REUSE, don't rebuild)** — `src/pages/{FulfillmentDashboard,FulfillmentOrderDetails}.jsx` + related functions; storefront orders are pushed into this existing flow.
- Pricing/promos/trial — `softwareDataCalculator.jsx`, `calculateLocationBreakdown.js`, `applyPromoCode`, `TrialConfigurator.jsx`.
- Data-model reference — `base44/entities/Configuration.jsonc`.

## Target architecture

```
New repo: simple-rfid-storefront   (Dockerized Next.js, separate GitHub repo)
├── app/        (storefront) reorder/catalog/cart/checkout ; (account) orders/invoices/subs ; api/ routes
│   └── api/    auth/login, catalog, checkout, subscriptions, orders, webhooks, integrations
├── lib/        config+secrets module, provider interfaces, event bus + outbox, idempotency, auth (pluggable→SSO)
├── prisma/     Postgres schema + migrations
└── Dockerfile, .env.example
```
**Postgres models:** `Customer`/`CustomerLink` (SimpleRFID acct ↔ Stripe ↔ GHL ↔ QBO),
`User` (roles/grants/locations), `Order`+`OrderLineItem`, `Subscription`, `CatalogOverride`
(enable/disable + compatibility on Stripe products). Fulfillment-specific data stays with the
existing dashboard; the store pushes orders to it.

## Open decisions (resolve early)

1. **Fulfillment integration shape** — exactly how store orders land in the existing dashboard
   (push an order-intake record into the quote tool's order store vs. a shared order API). Pick
   the simplest path that keeps one queue.
2. **Account linking at login** — how a store login maps to the right Stripe customer +
   SimpleRFID account (email match? invite flow? lookup by company?).
3. **Design references** — (visual direction locked: Shopify-store + Stripe-portal in SimpleRFID
   brand) gather SimpleRFID brand assets; optionally specific products to emulate.
4. **Consumable self-cancel mechanics** — confirm "cancel" on a consumable subscription just
   stops future renewals (vs. immediate), and that SaaS/location subs never show a cancel button.
5. **Email & job runner** — portable transactional email + a queue/cron for outbox/drip.
6. **SSO later** — confirm SimpleRFID Portal can issue customer SSO tokens when we're ready to
   swap login → SSO (not a v1 blocker anymore).

## Verification (for the eventual build)

- **Phase 1:** click through the prototype; run a Stripe **test-mode** checkout with a test card;
  confirm no real charges and no secrets in the browser bundle.
- **Phase 2:** place a store order; confirm it appears in the **existing fulfillment dashboard**
  and a Shippo **test** label + tracking email are produced.
- **Phase 3:** confirm QBO **sandbox** invoice, saved card (token only — no PAN stored), and a
  consumable subscription the customer can self-cancel.
- **Phase 4:** confirm SaaS subs show **no cancel button**; forced QBO/Shippo failures land in the
  event log and retry idempotently.
- **Portability:** `docker build` + run against a fresh Postgres using only env vars.
