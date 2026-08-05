import type { FulfillmentOrder } from "../fulfillment/types";

/**
 * Order-notification provider (portability layer). Alerts the team that a new
 * store order came in — Slack today, but behind this interface so email/SMS/etc.
 * can be added or swapped without touching the checkout/webhook code.
 */
export interface OrderNotifier {
  readonly name: string;
  /** Best-effort: implementations MUST NOT throw (a failed alert can't break the order). */
  notifyNewOrder(order: FulfillmentOrder): Promise<void>;
}
