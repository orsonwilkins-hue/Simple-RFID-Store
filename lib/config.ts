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
  app: {
    baseUrl: optional("NEXT_PUBLIC_BASE_URL") || "http://localhost:3000",
  },
};

export { required };
