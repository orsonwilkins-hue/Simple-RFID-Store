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
    mode: optional("STRIPE_MODE") || "test",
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
  app: {
    baseUrl: optional("NEXT_PUBLIC_BASE_URL") || "http://localhost:3000",
  },
};

export { required };
