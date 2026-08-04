# SimpleRFID Integration — What the Storefront Needs (Developer Brief)

**Purpose:** the new customer storefront needs access to **SimpleRFID's own software**
(where all customer data lives) to work as intended. This is the full list of what we
need to **talk through and ask about** so we can launch ASAP.

**One-line summary:** we need a SimpleRFID API that is **read *and* write** — *read* for
identity, accounts, equipment, and usage; *write* for provisioning locations, users,
labels, and equipment — plus **SSO** so customers land in the store already logged in.

---

## ✅ Master checklist — everything we need from SimpleRFID

**Authentication**
- [ ] SSO (JWT / OpenID Connect) so a logged-in SimpleRFID user enters the store already authenticated
- [ ] SSO token carries: user id, email, name, company/account id, `locations[]`, and grants (`can_submit`, `can_approve`, `can_purchase`)
- [ ] Token exchange + "who am I" endpoints (e.g. `POST /sso/exchange`, `GET /me`)

**Read APIs (pull customer data into the store)**
- [ ] Account/company details, contacts, billing + shipping addresses
- [ ] Locations per company
- [ ] Users + roles/permissions per account
- [ ] Per-location approver overrides (approver scoped to specific locations)
- [ ] Equipment owned per location (printers, readers, hardware) — for "your equipment" + compatibility
- [ ] Label/ribbon usage telemetry per location — powers "running low / time to reorder"

**Write / Provisioning APIs (create data in SimpleRFID)** ⭐ current gap
- [ ] **Create locations at signup** (quote tool) — based on how many locations the customer signs up for
- [ ] **Create locations self-serve from the store** ("Add Location") — store creates it in SimpleRFID automatically
- [ ] Create / invite additional users
- [ ] Add label type/size
- [ ] Register / add equipment (e.g. `POST /equipment/register`)
- [ ] Enforce **device/equipment limits by subscription tier** (+ grace window before new devices activate)

**Account linking & support**
- [ ] Map a store user/order → the right SimpleRFID account → the existing Stripe customer
- [ ] "Act as customer" support mode (our team acts on a customer's behalf, audited)

**Access / logistics**
- [ ] API auth method (API key / OAuth) + docs
- [ ] Test **and** production credentials
- [ ] Who owns/maintains the SimpleRFID API

---

## 🚧 Store features we CAN'T launch until SimpleRFID is built

These are features we want in the store and are ready to build — but each is **blocked
until SimpleRFID develops the capability that makes it possible.** (Feature → what
SimpleRFID must build.)

1. **Auto-login / SSO into the store** — a customer logged into SimpleRFID lands in the
   store already authenticated → *needs SimpleRFID SSO (JWT/OIDC).*
2. **Real per-customer accounts** — the store knows who's logged in, their company + contacts
   (today it's a fake stand-in user) → *needs SimpleRFID identity + account read API.*
3. **Multi-location experience** — view/order/manage per location, ship-to per location
   → *needs SimpleRFID locations read API.*
4. **Self-serve "Add Location"** — customer adds a new location in the store and it's created
   in SimpleRFID automatically → *needs SimpleRFID create-location write API (+ quote tool
   creating locations at signup by count).*
5. **"Your equipment" view** — show printers/readers each location owns; filter compatible
   consumables → *needs SimpleRFID equipment read API.*
6. **Smart reorder / "running low"** — predict when a customer runs out from real usage
   → *needs SimpleRFID label/ribbon usage telemetry.*
7. **Printing history** — show a customer's print/usage history → *needs SimpleRFID usage
   history read.*
8. **Permission-based ordering & approval workflow** — submit-only users request; approvers/
   purchasers check out; who-can-do-what comes from SimpleRFID → *needs SimpleRFID
   permissions/grants (+ per-location overrides).*
9. **Add readers/equipment with plan limits** — customer adds devices, capped by subscription
   tier with a grace window → *needs SimpleRFID register-equipment write + device-limit rules.*
10. **Add label type/size** — customer configures a new label type → *needs SimpleRFID write API.*
11. **"Act as customer" support mode** — our team acts on a customer's behalf (audited)
    → *needs SimpleRFID impersonation/permission support.*
12. **Full signup provisioning** — at signup, auto-create account + **locations** + super-admin
    + label sizes + device licenses → *needs SimpleRFID provisioning APIs (locations + licenses
    are the missing pieces today).*
13. **Account linking** — tie a store user to the right SimpleRFID account + Stripe customer
    → *needs a SimpleRFID linking mechanism.*

> Everything else in the store (browsing, cart, Stripe payments, orders into the fulfillment
> dashboard, Shippo shipping) works **without** SimpleRFID. The 13 above are the ones gated on it.

---

## Context: what the store already does (so scope is clear)

Working today, no SimpleRFID needed for these:
- **Catalog** → Stripe (managed in Stripe)
- **Payments** → Stripe (real test payments, webhook-confirmed)
- **Fulfillment intake** → pushes orders into the existing quote-tool dashboard (Base44) — verified
- **Shipping rates + tracking** → Shippo (our side, keys pending)

So **we only need SimpleRFID for the identity + customer-data + provisioning layer** below.
Everything currently runs on stubbed/demo data until this access exists.

---

## Detailed requirements

### 1. SSO — single sign-on
A logged-in SimpleRFID user lands in the store already authenticated (no second login).
- Short-lived **SSO token (JWT/OIDC)** the store can trust and verify (signing keys).
- Claims: `user_id`, `email`, `name`, company/account id, `locations[]`, grants
  (`can_submit`, `can_approve`, `can_purchase`).
- Endpoints implied by our flow doc: `POST /sso/exchange`, `GET /me`.

### 2. Account / locations / users / permissions (read)
- Company details, contacts, billing + shipping addresses.
- Locations per company (to scope orders/equipment/reorders).
- Users + roles/permissions; **per-location approver overrides** (yes/no per location).

### 3. Equipment owned, per location (read)
- Printers, readers, hardware per location — "your equipment" + consumable compatibility.

### 4. Label/ribbon usage telemetry (read)
- Consumption + print frequency per location, to predict reorders. Ask: available? granularity?

### 5. Account linking
- How a store user/order maps to the SimpleRFID account + existing Stripe customer
  (email match? account id? invite/link flow?).

### 6. Provisioning — CREATE things in SimpleRFID (write) ⭐ the gap
Today the quote tool creates the **account + super-admin user** at signup, but **NOT
locations.** We need:
- **Create locations at signup** (quote tool) — count = how many they signed up for.
- **Create locations self-serve from the store** ("Add Location") — store creates it in
  SimpleRFID automatically, no team member involved.
- Create/invite users, add label type/size, register equipment.
- **Device limits by subscription tier** + grace window before new devices activate.

---

## Provisioning sequence (order of operations, from our flow doc)

```
Signup / new customer:
  1. Create Customer (account)
  2. Create Locations   ← the count they signed up for   (CURRENT GAP)
  3. Create Super-Admin user  → send password/set-up email
  4. Create label type/size
  5. Grant device licenses  (how many = subscription tier)

Later, from the store (self-serve):
  • "Add Location"  → store calls SimpleRFID → new location created
  • "Add Reader / equipment"  → register equipment (within subscription limit + grace window)
```

---

## Permissions model

- **Grants (per user):** `can_submit`, `can_approve`, `can_purchase`.
  - Manager/Admin: all locations, submit + approve + purchase.
  - Standard user: at least submit; approve/purchase are per-user grants.
- **Per-location overrides:** an approver can be limited to specific locations.
- **Store cart behavior:** submit-only users create a **request**; approvers can **check out**.
- **"Act as customer"** support mode for our internal team (audited).

---

## Open questions to answer in the meeting

1. Does SimpleRFID support **SSO (OIDC/JWT)** today, or does it need building? Timeline?
2. Is there a **customer/account REST API** (accounts, locations, users, permissions)? Auth + docs?
3. **Can we CREATE locations via API** — at signup (based on location count) **and** self-serve from the store? Endpoint?
4. Other **write endpoints** — invite user, add label type/size, register equipment — and how do **device limits tie to subscription tier** (+ grace window)?
5. Is **equipment-owned** data queryable per location?
6. Is **label/ribbon usage telemetry** exposed via API? At what granularity?
7. Are **per-location approver overrides** and an **"act as customer" support mode** supported?
8. How do we **link** a store user → SimpleRFID account → Stripe customer?
9. Who owns/maintains the SimpleRFID API, and how do we get **test + prod credentials**?

---

## Why this is low-risk to build

Every external dependency in the store sits behind a **swappable interface** (same pattern
we use for Stripe, catalog, and fulfillment). SimpleRFID's SSO + data + provisioning drop
into isolated modules — no rewrite. Until the access exists, these features run on
stubbed/demo data, so **development isn't blocked** — we just can't go live on the
personalized/customer-facing features without it.
