# CLAUDE.md — Simple RFID Storefront

> This file is the **project-specific** guide for the storefront code. It operates
> *under* the overarching **WAT framework** (Workflows, Agents, Tools) defined in the
> parent folder's `../CLAUDE.md` — that's the standard operating process; this file is
> the app's tech context. When the two are both relevant, follow the WAT process and
> use the details here to execute.

## What this is

A **standalone customer storefront + account portal for Simple RFID** — a Next.js web
app, separate from the quote tool. It lets customers reorder labels/ribbons, subscribe
to consumables, pay via Stripe, and manage their account. Orders (from the store or the
quote tool) are meant to feed **one shared fulfillment queue**.

The full strategy and phasing live in `PLAN.md`; the running build log lives in
`PROGRESS.md`. **Read both before making product decisions.**

## V1 goal (current focus)

**An internal ordering tool first.** Orson + the SimpleRFID team log in and place real
orders for equipment and labels — real Stripe payments (test mode → then live) and real
fulfillment — *before* opening it to customers. Customer-facing features already built
(public signup, subscriptions, etc.) stay in the codebase but aren't the V1 priority.
The bigger vision: fold this into SimpleRFID software with SSO so a logged-in customer
lands in a store that already knows their account, permissions, and print history.

## Tech stack

- **Next.js 14.2.35** (App Router) + **React 18** + **TypeScript**
- **Tailwind CSS 3** for styling; a small local UI kit in `components/ui/`
- **Stripe** (`stripe` v17) for checkout — test mode, with a mock fallback
- No database yet — orders persist in **browser localStorage** (see below)
- Dockerized (`Dockerfile`), 12-factor config via env vars

## Running locally

> ⚠️ **Drive quirk:** this repo lives on an external SSD where `npm run dev` fails with
> `next: command not found` (npm's symlink/PATH resolution breaks on the non-Mac
> filesystem). Call Next directly instead:

```bash
node node_modules/next/dist/bin/next dev      # → http://localhost:3000
node node_modules/next/dist/bin/next build
node node_modules/next/dist/bin/next start
```

`npm install` works fine. On a normally-formatted disk the standard `npm run dev` etc.
would work — this is purely an artifact of the SSD.

### Environment / secrets

Create `.env.local` (gitignored) for keys. Leave Stripe keys blank to use the built-in
mock checkout:

```
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
```

All env reads go through **`lib/config.ts`** (imports `server-only` — secrets never reach
the browser). The browser only ever sees `NEXT_PUBLIC_*` values. (Note: `README.md`
references a `.env.example` that doesn't exist yet — create one when keys stabilize.)

## Structure

```
app/            App Router pages + API routes
  page.tsx        reorder-first home
  products/       shop + product detail
  cart/ checkout/ order/success/
  account/        orders, subscriptions, invoices, team
  owner/          Ops fulfillment-queue preview + metrics
  login/
  api/            checkout, promo, shipping/rates, webhooks/stripe
components/      UI components (product cards, nav, bundles, upsell, metrics…)
lib/
  config.ts       single secrets/env reader (server-only)
  providers/      swappable provider layer (see below)
  orders.ts       order creation/persistence (localStorage today)
  subscriptions.ts, promo.ts, cart-context.tsx, sample-data.ts
knowledge/      drop brand assets / team context / refero refs here (read for background)
```

## Key conventions & decisions (don't break these)

- **Provider pattern for integrations.** `lib/providers/` defines interfaces
  (`PaymentProvider`, `ShippingProvider`) with a **real** impl (Stripe/Shippo) and a
  **mock** impl, selected at runtime by whether the relevant key is set. Add new
  integrations the same way — never hardcode a vendor in a route.
- **Secrets server-side only**, always via `lib/config.ts`. Never read `process.env`
  for a secret in client code or pass one to the browser.
- **No raw card data** on our server — payments go through Stripe Checkout/Elements.
- **Orders are in localStorage for now** (`lib/orders.ts`), so the prototype runs with
  zero setup. Replacing this with **Prisma + Postgres** is a planned step; keep all
  persistence behind `lib/orders.ts` so the swap stays contained.
- **`/owner` is a preview**, not the real fulfillment dashboard. The real integration
  pushes store orders into the existing quote-tool fulfillment flow.
- **Catalog source of truth = Stripe** (port the quote tool's `getStripeProducts`
  pattern). QuickBooks is accounting-only.

## Current state (from PROGRESS.md)

Phase 1 (clickable prototype) **done**, plus most of a Phase 2 prototype (shipping rate
selection, working consumable subscriptions, smart reorder, cross-sell, bundles, guided
shopping, promo engine, Ops metrics) — **all on mock data**. The gap to "real" is wiring
keys + a database + the real fulfillment connection, not rebuilding features.

## What still needs Orson (can't be faked)

Stripe test keys → then live; Postgres URL; the real products/SKUs to sell; brand
assets; access/decisions to connect the real fulfillment dashboard. Don't invent these —
ask, or look in `knowledge/`.
