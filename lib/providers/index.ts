import "server-only";
import { serverConfig } from "../config";
import type { PaymentProvider } from "./types";
import { StripePaymentProvider } from "./payment/stripe";
import { MockPaymentProvider } from "./payment/mock";

/**
 * Provider registry. Selects a real provider when credentials are present,
 * otherwise falls back to a mock so the app runs with zero configuration.
 */
export function getPaymentProvider(): PaymentProvider {
  if (serverConfig.stripe.enabled) {
    return new StripePaymentProvider(serverConfig.stripe.secretKey);
  }
  return new MockPaymentProvider();
}
