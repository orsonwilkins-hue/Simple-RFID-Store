import "server-only";
import type {
  FulfillmentOrder,
  FulfillmentProvider,
  FulfillmentResult,
} from "./types";

/**
 * Mock fulfillment provider — used when no Base44 credentials are set. It logs the
 * exact order it WOULD push (so the end-to-end flow is verifiable without touching
 * the live queue) and returns a fake external id. This keeps the storefront fully
 * runnable with zero configuration.
 */
export class MockFulfillmentProvider implements FulfillmentProvider {
  readonly name = "mock";

  async pushOrder(order: FulfillmentOrder): Promise<FulfillmentResult> {
    // eslint-disable-next-line no-console
    console.log(
      "[fulfillment:mock] would push order to dashboard:",
      JSON.stringify(order, null, 2),
    );
    return { ok: true, externalId: `mock_${order.storefrontOrderId}` };
  }
}
