# PROJECT STATUS — Simple RFID Storefront

_Last updated: 2026-06-19_

Standalone Next.js 14 + Tailwind + Stripe customer storefront. Repo:
`orsonwilkins-hue/Simple-RFID-Store`, cloned inside the WAT-framework workspace.
**V1 = internal ordering tool first** (real orders for equipment/labels via Stripe),
then the full customer-facing vision (SSO + SimpleRFID personalization).

> **Run locally (external-SSD quirk):** `npm run dev` fails; use
> `node node_modules/next/dist/bin/next dev` → http://localhost:3000

---

## ✅ Done & verified this era

- **Catalog = live from Stripe** — 45 real products, images/prices/metadata from Stripe;
  nothing hardcoded. Backend items (fees/software/etc.) filtered out. (`lib/catalog.ts`,
  `lib/catalog-context.tsx`, `app/api/catalog`)
- **Whole store on real data** — home, shop, product detail, cart, checkout, account,
  ops, help-me-choose. Demo sections (reorder/running-low/bundles) derived from real
  products (`lib/demo.ts`).
- **Real Stripe test payments** — hosted checkout, **server-confirmed via webhook**
  (`checkout.session.completed` verified through the Stripe CLI listener).
- **Fulfillment push to Base44** — swappable `FulfillmentProvider`; on payment the
  webhook rebuilds the order and POSTs it into the quote-tool `Configuration` entity.
  **Connection verified** (test order created + deleted). Endpoint:
  `https://app.base44.com/api/apps/{APP_ID}/entities/Configuration`, auth `api_key` header.
  Custom fields `source` + `storefront_order_id` were added to the entity by Orson.
- **Cart-clear-after-purchase bug fixed** (hydration race).
- **Brand redesign** — Poppins, navy chrome (header/footer) + light shopping pages,
  gradient "orbs", real logo, polished cards. Brand source: `knowledge/brand-guide.md`.
- **SimpleRFID External API v3 connected + verified** — real locations/equipment/
  inventory/products returned with Orson's token. Full notes:
  `knowledge/simplerfid-api-notes.md`.

## ⚠️ UNCOMMITTED on branch `feature/orders-to-dashboard`

Committed + pushed: 7 commits through `1eec842`. **NOT yet committed:**
- Fulfillment webhook→push wiring (`app/api/checkout/route.ts`,
  `app/api/webhooks/stripe/route.ts`, `lib/providers/fulfillment/base44.ts`, `lib/config.ts`)
- The entire **design redesign** (`tailwind.config.ts`, `app/globals.css`, `app/layout.tsx`,
  `app/page.tsx`, `components/*`)
- New knowledge docs (`brand-guide.md`, `simplerfid-api-notes.md`,
  `simplerfid-integration-requirements.md`)
→ **Commit these before major new work.** (Workflow: ask Orson before commit/push.)

## ⏳ Pending (priority order)

1. **Commit + push** the uncommitted fulfillment + design + docs work.
2. **Fulfillment full-loop test** — real payment → webhook → order in Base44 dashboard
   (tagged `SimpleRFID Storefront (TEST)`), verify, then delete. (Listener must be running:
   `stripe listen --api-key <sk_test> --forward-to localhost:3000/api/webhooks/stripe`.)
3. **SimpleRFID read module** — build a swappable module (locations/equipment/printing);
   surface **real locations + equipment on the Account page** (retire fake `SAMPLE_USER`);
   then reorder intelligence from printing history.
4. **Shippo** — real shipping rates at checkout + tracking/status webhook (needs token).
5. **Account foundation** — auth + database (Postgres) for real logins, roles,
   approval workflow (submit→approve→purchase), persistent order history.
6. **SimpleRFID provisioning gap** — create-location / provisioning writes are NOT in the
   external API; confirm with the developer where that lives.

## Integrations status

| Integration | Status |
|---|---|
| Stripe (catalog + payments) | ✅ Live (test mode), webhook-confirmed |
| Base44 fulfillment | ✅ Connection verified; full-loop test pending |
| SimpleRFID API v3 | ✅ Connected/verified (read); account-scoped token (vendor 1212) |
| Shippo | ⬜ Not started (mock rates) — needs token |
| Auth / database | ⬜ Not started (fake SAMPLE_USER, localStorage) |
| QuickBooks / GHL / HubSpot | ⬜ Later |

## Key references
- `knowledge/simplerfid-api-notes.md` — verified SimpleRFID API v3 (endpoints, data model)
- `knowledge/simplerfid-integration-requirements.md` — developer brief (13 features, gaps)
- `knowledge/base44-fulfillment-integration.md` — Base44 order-push spec
- `knowledge/brand-guide.md` — brand system
- `PLAN.md` / `PROGRESS.md` — original strategy + build log
- Secrets in `.env.local` (gitignored): Stripe, Stripe webhook, Base44, SimpleRFID.
