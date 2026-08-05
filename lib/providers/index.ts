import "server-only";
import { serverConfig } from "../config";
import type { PaymentProvider, ShippingProvider } from "./types";
import { StripePaymentProvider } from "./payment/stripe";
import { MockPaymentProvider } from "./payment/mock";
import { MockShippingProvider } from "./shipping/mock";
import { ShippoShippingProvider } from "./shipping/shippo";
import type { FulfillmentProvider } from "./fulfillment/types";
import { Base44FulfillmentProvider } from "./fulfillment/base44";
import { MockFulfillmentProvider } from "./fulfillment/mock";
import type { SimpleRfidProvider } from "./simplerfid/types";
import { SimpleRfidApiProvider } from "./simplerfid/api";
import { MockSimpleRfidProvider } from "./simplerfid/mock";
import type { OrderNotifier } from "./notifications/types";
import { SlackOrderNotifier } from "./notifications/slack";
import { MockOrderNotifier } from "./notifications/mock";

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
  // Live Shippo rates when a token is configured; otherwise the mock keeps
  // checkout fully functional with plausible rates.
  if (serverConfig.shipping.enabled) {
    return new ShippoShippingProvider(serverConfig.shipping.shippoToken);
  }
  return new MockShippingProvider();
}

export function getFulfillmentProvider(): FulfillmentProvider {
  // ── THE ONE SWAP POINT for the whole fulfillment destination ──────────────
  // Every store order flows into the SAME fulfillment dashboard the quote tool
  // uses, so all orders live in one place. That dashboard runs on Base44 TODAY,
  // so Base44 is the current implementation.
  //
  // When Base44 is deprecated across everything (Orson's plan), the migration is:
  // write ONE new provider that implements FulfillmentProvider against the new
  // backend and return it here instead. No other store code changes — the neutral
  // FulfillmentOrder contract is what both this and the future backend consume.
  if (serverConfig.fulfillment.enabled) {
    return new Base44FulfillmentProvider(
      serverConfig.fulfillment.base44ApiKey,
      serverConfig.fulfillment.base44AppId,
      serverConfig.fulfillment.base44BaseUrl,
      serverConfig.fulfillment.source,
    );
  }
  // No creds → log-only mock (keeps checkout runnable without hitting the queue).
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

export function getOrderNotifier(): OrderNotifier {
  // Slack alert to the orders channel when creds are set; logs otherwise.
  if (serverConfig.slack.enabled) {
    return new SlackOrderNotifier(
      serverConfig.slack.botToken,
      serverConfig.slack.ordersChannel,
    );
  }
  return new MockOrderNotifier();
}
