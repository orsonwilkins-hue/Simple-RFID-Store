import "server-only";
import { serverConfig } from "../config";
import type { PaymentProvider, ShippingProvider } from "./types";
import { StripePaymentProvider } from "./payment/stripe";
import { MockPaymentProvider } from "./payment/mock";
import { MockShippingProvider } from "./shipping/mock";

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

export function getShippingProvider(): ShippingProvider {
  // Phase 2: when SHIPPO_API_TOKEN is set, return a real ShippoShippingProvider
  // here (same interface). Until then, the mock keeps checkout fully functional.
  return new MockShippingProvider();
}
