# Simple RFID — Customer Storefront (Phase 1 prototype)

A standalone, portable customer storefront + account portal for Simple RFID. This
is the **Phase 1 clickable prototype**: real screens, a real Stripe **test-mode**
checkout, and sample data — no live QuickBooks / Shippo / SimpleRFID yet.

> **This is a self-contained project.** It has its own `package.json`, Dockerfile,
> and config. To move it into its own GitHub repository, just copy this `storefront/`
> folder into a fresh repo — nothing here depends on the quote-tool code around it.

## What you can click through

**Storefront**
- **Reorder-first home** — "Running low" smart suggestions (consumption bars +
  one-click reorder), "your usual orders" reorder, popular consumables, and a
  **Help me choose** guided flow (`/help-me-choose`).
- **Shop** — **bundles** ("Bundles & save"), catalog with search + category
  filters, product detail pages with quantity + **Subscribe** toggle.
- **Cart** — quantity edits + **"frequently bought together"** cross-sell.
- **Checkout** — live **shipping-rate options**, payment choice (ACH / card +3% /
  wire), **promo codes** (`SAVE10`, `WELCOME15`, `TAKE25`), order summary.
- **Stripe test checkout** — with test keys set, a real Stripe Checkout session
  (card `4242 4242 4242 4242`, any future date/CVC). Without keys, a mock success
  flow so it's still fully clickable.
- **My Account** — order history (+ reorder), subscriptions (auto-renew toggle;
  self-cancel consumables; "call us" for software), invoices, team/roles.
- **Mobile-friendly** — bottom tab bar + responsive layouts.

**Ops**
- **`/owner`** — unified fulfillment-queue preview with live **metrics** and a
  step-by-step pipeline (Pending → Accepted → Picked → Packed → Label → Fulfilled).

## Run it locally

```bash
cd storefront
npm install
cp .env.example .env.local   # optional: add Stripe TEST keys
npm run dev                  # http://localhost:3000
```

### Use a real Stripe test checkout (optional)

Add your Stripe **test** keys to `.env.local`:

```
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
```

Leave them blank to use the built-in mock checkout.

## Security & portability notes

- **Secrets are server-only.** `lib/config.ts` is the single place that reads the
  environment, and it imports `server-only` so secrets can never reach the browser
  bundle. The browser only sees `NEXT_PUBLIC_*` values.
- **No raw card data** touches the server — payments go through Stripe Checkout.
- **12-factor / portable.** Configure everything via env vars; the included
  `Dockerfile` builds a host-agnostic standalone server (Vercel, AWS, GCP,
  self-hosted — your team's choice).

## Run with Docker

```bash
docker build -t simple-rfid-storefront .
docker run -p 3000:3000 --env-file .env.local simple-rfid-storefront
```

## Roadmap (see the approved plan)

Phase 1 (this) → Phase 2: live Shippo + orders into the existing fulfillment
dashboard → Phase 3: QuickBooks, saved cards, subscriptions, account portal,
multi-user → Phase 4: SaaS subscription management + go-live → Phase 5+: growth
features.
