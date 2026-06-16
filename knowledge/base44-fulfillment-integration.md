# Fulfillment integration — pushing storefront orders into the quote tool's queue

Source: Base44's own answer about the quote-tool app (the app that owns the
fulfillment dashboard). Captured 2026-06-15. This is the spec for how the
storefront sends orders into the existing fulfillment dashboard.

> ⚠️ **Forward-looking constraint:** Orson plans to eventually migrate the quote
> tool OFF Base44 and self-host it. So we build this behind a **`FulfillmentProvider`
> interface** (same swappable-provider pattern as Payment/Shipping). Base44 is just
> *one implementation*; when the quote tool moves, we swap the impl and the rest of
> the storefront doesn't change. Do NOT scatter Base44 specifics through the app.

## The data model

Orders live in the **`Configuration`** entity (it serves as both quote AND order
record in the quote tool).

- **Required core:** `company_name`, `contact_name`, `contact_email`
- **Status fields:**
  - `status`: `draft | quoted | pending_payment | processing | refunded | disputed`
  - `fulfillment_status`: `pending | processing | fulfilled | cancelled | manual_shipping_required`
- **Financials:** `total_one_time` (number, dollars), `hardware_total` (dollars)
- **Shipping:** `shipping_address`, `shipping_city`, `shipping_state`, `shipping_postal_code`, `shipping_country`
- **Line items — IMPORTANT:** NOT in `hardware_items_breakdown` (that's usually
  empty). Real line items live inside a **`locations[]`** array. Each location has
  typed buckets: `readers`, `printers`, `labels`, `ribbons`. For a storefront order,
  send a single `locations[0]` and distribute cart items into the right bucket.
  Each item: `{ name, sku, quantity, unit_price, stripe_product_id, stripe_price_id,
  model, image? }`. **`stripe_product_id`, `stripe_price_id`, `quantity`,
  `unit_price` are essential** (dashboard uses them for financial calc).
  → This is why the catalog must be Stripe-sourced: we need each product's Stripe
  product/price ids to send a complete order. A `fulfillment_kind` on each Stripe
  product (reader/printer/label/ribbon) tells us which bucket it goes in.

## To make an order enter the "New Orders" queue

Create a `Configuration` with:
- `status: "processing"`
- `fulfillment_status: "pending"`

(The dashboard queries for records where status ≠ draft and fulfillment_status = pending.)

## How to create it (recommended path)

Base44 REST Entity API — NOT a custom function:

```
POST https://api.base44.com/v1/apps/{APP_ID}/entities/Configuration
Authorization: Bearer {API_KEY}
Content-Type: application/json

{
  "company_name": "Storefront Customer",
  "contact_name": "John Doe",
  "contact_email": "john@example.com",
  "status": "processing",
  "fulfillment_status": "pending",
  "total_one_time": 500.00,
  "shipping_address": "123 Main St",
  "shipping_city": "Denver",
  "shipping_state": "CO",
  "shipping_postal_code": "80202"
}
```

- **Auth:** service-level API key generated in Base44 project settings → `Authorization: Bearer`.
- Keep `APP_ID` and `API_KEY` server-side only (in `.env.local` / `lib/config.ts`).

## What Orson needs to do in Base44 before we can wire it

1. **Generate a service-level API key** (Base44 project settings).
2. **Add two custom fields to the `Configuration` entity:**
   - `source` (string) — e.g. "SimpleRFID Storefront" — to distinguish store orders
     from quote-tool orders in the dashboard.
   - `storefront_order_id` (string) — our own unique order id, used for idempotency
     (we check it exists before POSTing, since Base44 has no idempotency header).

## Dependency this revealed

Because each line item needs `stripe_product_id` + `stripe_price_id`, the storefront
catalog must be **sourced from Stripe first** — that's where those ids come from. So
the build order is: **Stripe catalog → then fulfillment push** (push sends complete
orders). Items are routed into reader/printer/label/ribbon buckets via a
`fulfillment_kind` we set in each Stripe product's metadata.

## ⚠️ Testing caution

POSTing test orders hits the **live quote-tool database** your fulfillment team uses.
Test orders will appear in their real queue. Before testing: tag them clearly via
`source`, and plan to delete them after — or check whether Base44 offers a separate
test/sandbox environment. Don't pollute the team's live queue unknowingly.
