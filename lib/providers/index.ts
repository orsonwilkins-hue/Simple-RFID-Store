import "server-only";
import { serverConfig } from "../config";
import type { PaymentProvider, ShippingProvider } from "./types";
import { StripePaymentProvider } from "./payment/stripe";
import { MockPaymentProvider } from "./payment/mock";
import { MockShippingProvider } from "./shipping/mock";
import type { FulfillmentProvider } from "./fulfillment/types";
import { Base44FulfillmentProvider } from "./fulfillment/base44";
import { MockFulfillmentProvider } from "./fulfillment/mock";
import type { SimpleRfidProvider } from "./simplerfid/types";
import { SimpleRfidApiProvider } from "./simplerfid/api";
import { MockSimpleRfidProvider } from "./simplerfid/mock";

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

export function getFulfillmentProvider(): FulfillmentProvider {
  // Pushes orders into the quote tool's dashboard. Base44 today; swap this one
  // line when the quote tool migrates off Base44. Falls back to a logging mock
  // when no Base44 credentials are set (so we never hit the live queue by accident).
  if (serverConfig.fulfillment.enabled) {
    return new Base44FulfillmentProvider(
      serverConfig.fulfillment.base44ApiKey,
      serverConfig.fulfillment.base44AppId,
      serverConfig.fulfillment.base44BaseUrl,
      serverConfig.fulfillment.source,
    );
  }
  return new MockFulfillmentProvider();
}

export function getSimpleRfidProvider(): SimpleRfidProvider {
  // Reads the customer's real locations/equipment/inventory/printing from the
  // SimpleRFID platform. Falls back to a clearly-labelled mock when no token is set.
  if (serverConfig.simplerfid.enabled) {
    return new SimpleRfidApiProvider(
      serverConfig.simplerfid.apiKey,
      serverConfig.simplerfid.baseUrl,
    );
  }
  return new MockSimpleRfidProvider();
}
