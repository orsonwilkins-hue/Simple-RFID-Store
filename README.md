# Simple RFID — Customer Storefront (Phase 1 prototype)

A standalone, portable customer storefront + account portal for Simple RFID. This
is the **Phase 1 clickable prototype**: real screens, a real Stripe **test-mode**
checkout, and sample data — no live QuickBooks / Shippo / SimpleRFID yet.

> **This is a self-contained project** with its own `package.json`, Dockerfile,
> and config — portable to any host (Vercel, AWS, GCP, self-hosted).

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
npm install
cp .env.example .env.local   # optional: add a Stripe TEST key
npm run dev                  # http://localhost:3000
```

### Use a real Stripe test checkout (optional)

Checkout uses Stripe **hosted Checkout**, so only the server-side secret key is
needed — there's no publishable key and no card data ever touches our server.

Get a test key from <https://dashboard.stripe.com/test/apikeys> (starts
`sk_test_`) and add it to `.env.local`:

```
STRIPE_SECRET_KEY="sk_test_..."
```

Leave it blank to use the built-in mock checkout. Pay with test card
`4242 4242 4242 4242`, any future expiry, any CVC.

## Deploy to Vercel

The repo includes `vercel.json` (Next.js preset) and a `.env.example`. No code
changes are needed to deploy.

1. In Vercel, **Add New → Project** and import the
   `orsonwilkins-hue/simple-rfid-store` repo.
2. Framework preset auto-detects **Next.js**; keep the defaults.
3. Under **Environment Variables**, add `STRIPE_SECRET_KEY` = your `sk_test_…`
   key (Production + Preview). Everything else is optional — unset means mock.
4. **Deploy.** The Stripe success/cancel redirects auto-detect the deployment
   domain, so no `NEXT_PUBLIC_BASE_URL` is required (set it only for a custom
   domain).

To place a real test order: open the deployed URL → add to cart → checkout →
pay with `4242 4242 4242 4242`. The order lands in **My Account** and the
**`/owner`** ops queue.

> Webhook (optional, Phase 3): point a Stripe webhook at
> `https://<your-domain>/api/webhooks/stripe` and set `STRIPE_WEBHOOK_SECRET`
> to the signing secret. Without it, the endpoint safely no-ops.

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
