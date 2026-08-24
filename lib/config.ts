import "server-only";

/**
 * Single secrets / config module.
 *
 * This is the ONLY place in the app that reads server-side secrets from the
 * environment. Centralising it means we can swap the secret backend (Vercel env,
 * AWS Secrets Manager, Doppler, Vault, ...) without touching feature code — just
 * change how this module is populated. The `server-only` import guarantees a
 * build error if any of this is ever imported into a client component, so secrets
 * can never leak into the browser bundle.
 */

function optional(name: string): string {
  return process.env[name] ?? "";
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const serverConfig = {
  stripe: {
    // Test vs live is determined by the key itself (sk_test_… vs sk_live_…),
    // so there is intentionally NO separate mode flag.
    secretKey: optional("STRIPE_SECRET_KEY"),
    webhookSecret: optional("STRIPE_WEBHOOK_SECRET"),
    /** When false, the app runs in "mock checkout" mode (no real Stripe call). */
    get enabled() {
      return Boolean(this.secretKey);
    },
  },
  shipping: {
    shippoToken: optional("SHIPPO_API_TOKEN"),
    // Ship-FROM origin. Shippo's API doesn't expose which saved address is the
    // "default sender" (the flag comes back null), so we source it here — seeded
    // to match the Simple RFID default sender in the Shippo dashboard. Override
    // via env if the warehouse address ever changes.
    from: {
      name: optional("SHIPPO_FROM_NAME") || "Simple RFID",
      company: optional("SHIPPO_FROM_COMPANY") || "Simple RFID",
      street1: optional("SHIPPO_FROM_STREET1") || "766 N 2860 E Suite 101",
      city: optional("SHIPPO_FROM_CITY") || "St. George",
      state: optional("SHIPPO_FROM_STATE") || "UT",
      zip: optional("SHIPPO_FROM_ZIP") || "84790",
      country: optional("SHIPPO_FROM_COUNTRY") || "US",
      phone: optional("SHIPPO_FROM_PHONE") || "",
    },
    // Parcel estimate for rating. We don't have reliable per-product weights, so
    // weight = base + perItem × units. Tunable via env; refine once products carry
    // real shipping weights.
    parcel: {
      baseOunces: Number(optional("SHIPPO_BASE_WEIGHT_OZ")) || 6,
      perItemOunces: Number(optional("SHIPPO_ITEM_WEIGHT_OZ")) || 8,
      lengthIn: Number(optional("SHIPPO_BOX_L_IN")) || 10,
      widthIn: Number(optional("SHIPPO_BOX_W_IN")) || 8,
      heightIn: Number(optional("SHIPPO_BOX_H_IN")) || 6,
    },
    /** When false, the mock shipping provider is used. */
    get enabled() {
      return Boolean(this.shippoToken);
    },
  },
  // Fulfillment: pushes placed orders into the quote tool's existing dashboard.
  // Today the quote tool lives in Base44; this is deliberately isolated behind the
  // FulfillmentProvider so it can be swapped when the quote tool moves off Base44.
  fulfillment: {
    base44ApiKey: optional("BASE44_API_KEY"),
    base44AppId: optional("BASE44_APP_ID"),
    base44BaseUrl: optional("BASE44_API_BASE_URL") || "https://app.base44.com/api",
    /** Label that tags storefront orders in the dashboard (e.g. mark test orders). */
    source: optional("FULFILLMENT_SOURCE") || "SimpleRFID Storefront",
    /** When false, the mock fulfillment provider is used (logs, no live push). */
    get enabled() {
      return Boolean(this.base44ApiKey && this.base44AppId);
    },
  },
  // SimpleRFID External API v3 — the customer's real locations, equipment,
  // inventory and printing history. Read-only; token is account-scoped (one vendor)
  // for the internal build. Isolated behind SimpleRfidProvider so a service-level
  // key + CustomerId scoping can drop in later for multi-customer.
  simplerfid: {
    apiKey: optional("SIMPLERFID_API_KEY"),
    baseUrl: optional("SIMPLERFID_API_BASE_URL") || "https://api.simplerfid.com",
    /** When false, the mock read-provider is used (sample data, badged as such). */
    get enabled() {
      return Boolean(this.apiKey);
    },
  },
  // Slack order notifications — the store's own "Store Order Notifications" app
  // (isolated from the quote tool's Slack app). Posts to the orders channel.
  slack: {
    botToken: optional("SLACK_BOT_TOKEN"),
    ordersChannel: optional("SLACK_ORDERS_CHANNEL") || "#orders",
    /** When false, the mock notifier is used (logs only). */
    get enabled() {
      return Boolean(this.botToken);
    },
  },
  // SimpleRFID SSO (OIDC). "Log in with SimpleRFID" — PKCE public client (no secret).
  // Identity + roles + StorePermission claims come from the token; see the Store
  // Permissions Usage Guide.
  oidc: {
    issuer: optional("SIMPLERFID_OIDC_ISSUER") || "https://identity.simplerfid.com",
    clientId: optional("SIMPLERFID_OIDC_CLIENT_ID"),
    redirectUri:
      optional("SIMPLERFID_OIDC_REDIRECT_URI") ||
      "http://localhost:5000/authentication/signin-callback",
    postLogoutRedirectUri:
      optional("SIMPLERFID_OIDC_POST_LOGOUT_REDIRECT_URI") ||
      "http://localhost:5000/authentication/signout-callback",
    scopes:
      optional("SIMPLERFID_OIDC_SCOPES") ||
      "openid profile email offline_access roles identity.api",
    sessionSecret: optional("AUTH_SESSION_SECRET"),
    /** When false, the "Log in with SimpleRFID" flow is disabled (no client id/secret). */
    get enabled() {
      return Boolean(this.clientId && this.sessionSecret);
    },
  },
  app: {
    baseUrl: optional("NEXT_PUBLIC_BASE_URL") || "http://localhost:5000",
  },
};

export { required };
