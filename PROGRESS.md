# Build progress

A running log of what's built and the decisions made autonomously (so you can
review them when you're back). See `PLAN.md` for the full approved plan.

## ✅ Phase 1 — Clickable prototype (done)

- Reorder-first home, shop (search + filters), product detail, cart, checkout.
- Stripe **test-mode** checkout with a **mock fallback** when no keys are set.
- Account portal: orders, subscriptions (auto-renew toggle, self-cancel
  consumables, call-to-cancel software), invoices, team/roles.
- Security: secrets server-only (`lib/config.ts`); no card data on our server.
- Portable: Dockerfile, 12-factor env, pinned Next 14.2.35.

## ✅ Phase 1.5 — Architecture + order flow (done, autonomous)

Built without needing your keys (still fully clickable on mock data):

- **Provider layer** (`lib/providers/`): `PaymentProvider` interface with a real
  `StripePaymentProvider` and a `MockPaymentProvider`, selected by
  `getPaymentProvider()` based on whether a Stripe key is present. Checkout route
  refactored to go through it. `ShippingProvider` interface stubbed for Phase 2.
  → This is the "no lock-in / swappable providers" requirement, made concrete.
- **Order flow** (`lib/orders.ts`): placing an order now creates an order record
  that appears in **My Account → Recent orders** AND in a new **Ops preview**
  queue (`/owner`) — so the unified-fulfillment idea is visible end-to-end.
- **Ops preview** (`/owner`): order queue with the full pipeline (Pending
  acceptance → Accepted → Picked → Packed → Label created → Fulfilled), advanceable
  step-by-step, generating a fake tracking number at the label step.

## ✅ Phase 2 (prototype) — shipping, subscriptions, mobile (done, autonomous)

- **Mobile-friendly**: added a fixed bottom tab bar for phones (Reorder / Shop /
  Cart / Account / Ops), responsive layouts stack to one column, tables scroll.
- **Shipping rate selection at checkout**: real selectable rate options (carrier,
  service, ETA, price) via a `ShippingProvider` (`MockShippingProvider` now;
  Shippo drops into the same interface when `SHIPPO_API_TOKEN` is set). New
  `/api/shipping/rates` route; checkout total reflects the chosen rate.
- **Working subscriptions**: the product "Subscribe" toggle now creates a real
  consumable subscription (`lib/subscriptions.ts`) that shows in My Account, where
  it can be auto-renew-toggled or cancelled (consumables only; software = call us).

## ✅ Phase 2 (cont.) — smart reorder + cross-sell (done, autonomous)

- **Smart reorder / "Running low"**: home shows consumables that are running low
  with consumption bars + days-left + one-click reorder (sample telemetry stands
  in for real SimpleRFID print data).
- **Cross-sell**: cart shows "Frequently bought together" recommendations based on
  what's in the cart (e.g. ribbons + printhead when labels are added).

## ✅ Phase 2 (cont.) — bundles + guided shopping (done, autonomous)

- **Bundles**: "Bundles & save" on the Shop page — hardware + consumables packaged
  at a discount, with one-click "Add bundle" and savings shown.
- **Help me choose** (`/help-me-choose`): a short guided flow (need → detail →
  recommendation) that suggests products and adds them to cart; routes big
  hardware needs to a "request a quote" CTA. Linked from the home hero.

## ✅ Phase 2 (cont.) — promo / discount engine (done, autonomous)

- **Promo codes at checkout**: server-validated discount engine (`lib/promo.ts` +
  `/api/promo`). Try `SAVE10`, `WELCOME15`, or `TAKE25`. Discount shows in the
  summary and reduces the total. Validated server-side at checkout too (never
  trusts a client-sent discount). Real Stripe path applies it via a one-time
  coupon; mock path reflects it directly.

## ✅ Phase 2 (cont.) — Ops metrics (done, autonomous)

- **Ops metrics** on `/owner`: order count, pending-acceptance count, total value,
  average order value, and a pipeline-distribution bar — computed live from the
  order set. Addresses the "robust metrics/reporting" feature.

## ✅ Phase 2 (cont.) — Vercel deploy prep + Stripe test wiring (done, autonomous)

Made the app deploy cleanly to Vercel and place real Stripe **test** orders with
just one env var:

- **Self-detecting redirect URLs**: checkout's Stripe success/cancel URLs now
  derive the live domain from the request (NEXT_PUBLIC_BASE_URL override →
  request origin → VERCEL_URL → localhost), so the hosted Checkout redirect works
  on any Vercel preview/prod domain with **zero config**. (Previously fell back to
  `localhost`, which would have broken the redirect in production.)
- **`.env.example`** added documenting every var; all optional (none set = full
  mock mode). Setting `STRIPE_SECRET_KEY` (sk_test_…) flips checkout to real
  Stripe TEST mode. Confirmed only the **secret key** is needed — we use hosted
  Checkout, so no publishable key and no card data on our server.
- **README**: added a step-by-step **Deploy to Vercel** section; corrected the
  Stripe section (dropped the unused publishable key) and stale `cd storefront`
  paths.
- Verified `npm run typecheck` and `npm run build` both pass clean.

**Still needs YOU (the two things I can't do from here):**
1. **Connect the repo to Vercel** — Add New → Project → import
   `orsonwilkins-hue/simple-rfid-store` (this container has no Vercel
   token/network, so I can't `vercel deploy` from here). *Or* hand me a
   `VERCEL_TOKEN` and I'll deploy via CLI.
2. **Stripe test secret key** — from <https://dashboard.stripe.com/test/apikeys>,
   set `STRIPE_SECRET_KEY` in Vercel's env vars. Then a `4242…` test card places
   a real test order end-to-end.

## Decisions I made on my own (please sanity-check)

1. **Order persistence is browser localStorage for now.** No database is wired
   yet (needs your Postgres). This keeps the prototype runnable with zero setup.
   Localized behind `lib/orders.ts`, so swapping to Prisma/Postgres is contained.
2. **Built an Ops "preview" queue rather than touching your Base44 dashboard.**
   The plan says *reuse* the existing fulfillment dashboard — I can't reach it
   from here, so `/owner` is a clearly-labeled stand-in showing what the unified
   queue looks like. The real integration pushes orders into your dashboard.
3. **ACH/wire are recorded but charged as card in checkout.** Stripe test cards
   are the reliable path for a prototype; real ACH/wire wiring is Phase 3.

## ⛔ Needs YOU before going further (can't be faked)

- **Keys** to flip mock → live test: Stripe (test), Shippo, QuickBooks sandbox,
  SimpleRFID, GoHighLevel. Everything already reads them from env vars.
- **Postgres URL** for real persistence; **brand assets + refero references** for
  visual polish; **access/decisions** to connect the real Base44 fulfillment
  dashboard; **a new GitHub repo** to host this (this session is locked to the
  quote-tool repo).

## Tracked follow-ups

- Upgrade to **Next.js 16** to clear remaining npm advisories (breaking; deliberate).
- Replace localStorage order store with **Prisma + Postgres** (`OrderRepository`).
- Wire **live Shippo** rates/labels (`ShippingProvider` Shippo impl).
