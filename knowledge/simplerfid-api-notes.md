# SimpleRFID External API v3 — integration notes (verified live)

Everything we confirmed by reading the spec + making real calls with Orson's token.
Use this to wire the SimpleRFID integration in the next session.

## Access
- **Docs:** https://api.simplerfid.com/scalar/#simplerfid-api-v3
- **OpenAPI spec:** https://api.simplerfid.com/swagger/v3/swagger.json
- **Base URL:** `https://api.simplerfid.com`
- **Auth (two options):**
  - `X-Api-Key` header — the portal API token (what we use server-side). ✅ verified working.
  - OAuth2 / **OpenID Connect** at `identity.simplerfid.com` (`/connect/authorize`,
    `/connect/token`; scopes: openid, profile, externalapi, product, product.media, printing)
    — this is the **SSO** mechanism for later.
- **Token scope:** Orson's current token is **account-scoped to `vendorId: 1212`** (his
  account). Perfect for the **internal** version. For customer-facing (many customers) we'll
  need a **service-level** key — the API supports cross-customer access via `CustomerId(s)`
  query params, so one service key + CustomerId scoping is the pattern.
- **Env:** `SIMPLERFID_API_KEY` (the token), `SIMPLERFID_API_BASE_URL=https://api.simplerfid.com`
  (both in `.env.local`, gitignored).

## Endpoints (12 total)
| Method | Path | What it is |
|---|---|---|
| GET | `/v3/locations` | Customer's locations (store/dc). ✅ verified |
| GET | `/v3/stations/printers` | Customer's **equipment** (printers: serial, DPI, firmware, status). ✅ verified |
| GET,POST | `/v3/printers/{serialNumber}/jobs` | **Print jobs = printing history** (the reorder signal) |
| GET | `/v3/inventory` | On-hand / scanned inventory per location (filters: LocationKey, Expired, ExpiresWithinDays, OlderThanDays…). ✅ verified |
| GET | `/v3/inventory/tags` | Individual RFID tags |
| GET,POST,PATCH | `/v3/products`, `/v3/products/{id}` | Customer's **product catalog** (what they print labels for) |
| GET,POST | `/v3/orders`, `/v3/orders/{id}` | SimpleRFID's own orders (NOT the store's orders) |
| GET | `/v3/printing/layout`, `/{id}` | Label layouts (CustomerId required) |
| GET | `/v3/media/products/{productId}/images/default` | Product images |

Most GET endpoints accept `CustomerId(s)` + `LocationKey(s)` filters, `Offset`/`Take` paging.

## Data model — what each thing MEANS (Orson's clarifications)
- **Products** = the customer's **catalog of their own goods**, used so we know **what to
  print on labels**. Often **synced from Shopify**. Items may or may not have RFID tags.
  → **NOT** the store's sellable catalog.
- **Inventory** = what's been **scanned / is on the shelf** at a location (real on-hand from
  RFID reads).
- **Locations** = customer locations. Live example: `Shop Location` (store:92219),
  `Warehouse` (dc:2608), both vendorId 1212.
- **Equipment** = the customer's printers (via `/stations/printers`). Live example: T820,
  T6604e, ZD621R, ZD500R.
- **Printing history** (`/printers/{serial}/jobs`) = labels printed → the **reorder signal**.

## Store vs SimpleRFID (avoid confusion)
- **Store's SELLABLE catalog = Stripe** (labels/ribbons/hardware customers buy). Unchanged.
- **SimpleRFID `/products` = the customer's OWN goods** they tag/print for (Shopify-synced).
  Two different catalogs — do not merge them.

## Reorder intelligence
- **Starting signal:** printing history (labels printed over time) → predict "running low."
- **Open caveat (Orson):** this doesn't account for **misprints / wasted labels**. A better
  consumption model may be needed later. Flagged, not solved.

## Feature mapping — what the API unblocks vs. remaining gaps
**✅ Available now:** SSO (OIDC) · real accounts (identity + CustomerId) · locations (read) ·
equipment (read) · printing history (reorder signal) · inventory · account linking (CustomerId).
**❌ / ⚠️ Gaps (confirm with developer — likely a separate internal/admin API):**
- **Create location / provisioning writes** — NO `POST /v3/locations` here (the #4/#12 gap)
- Add equipment; explicit **permissions/roles** API; **"act as customer"** endpoint
- "Add label type/size" — maybe via `POST /v3/products`, unconfirmed

## Next steps (NOT yet built — for the next session)
1. Build a **swappable SimpleRFID read module** (server-only): `getLocations`, `getPrinters`,
   `getInventory`, `getPrintJobs`. Reads key from config; isolated like our other providers.
2. Wire **real locations + equipment into the Account page** (replace the fake `SAMPLE_USER`).
3. Then **reorder intelligence** from printing history.
4. Ask developer where **provisioning (create-location)** lives — not in this external API.
