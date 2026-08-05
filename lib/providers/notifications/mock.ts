import "server-only";
import type { FulfillmentOrder } from "../fulfillment/types";
import type { OrderNotifier } from "./types";

/** Logs the order alert instead of posting to Slack (used when no bot token is set). */
export class MockOrderNotifier implements OrderNotifier {
  readonly name = "mock";

  async notifyNewOrder(order: FulfillmentOrder): Promise<void> {
    console.log(
      `[notify:mock] new order ${order.storefrontOrderId} — ${order.company} — $${(order.totalCents / 100).toFixed(2)}`,
    );
  }
}
