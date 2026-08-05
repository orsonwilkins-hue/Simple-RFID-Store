/**
 * Fulfillment provider interface.
 *
 * The storefront pushes placed orders into the company's ONE fulfillment queue
 * through this interface. Today that queue is the quote tool's dashboard, which
 * currently lives in Base44 (`Base44FulfillmentProvider`). When the quote tool is
 * migrated off Base44, write a new provider that implements this same interface and
 * swap it in `getFulfillmentProvider()` — no feature code changes.
 */

/**
 * Which typed bucket this line belongs in inside the dashboard's `locations` array.
 * The quote tool's Configuration entity splits items by product type rather than
 * using one flat list. This `kind` is assigned upstream from the catalog (Stripe
 * product metadata), so the fulfillment provider can route each line correctly.
 */
export type FulfillmentItemKind = "reader" | "printer" | "label" | "ribbon";

export interface FulfillmentLine {
  kind: FulfillmentItemKind;
  name: string;
  sku?: string;
  qty: number;
  unitAmountCents: number;
  /** Essential for the dashboard's financial calc — comes from the Stripe catalog. */
  stripeProductId?: string;
  stripePriceId?: string;
  /** Internal product model/reference, if known. */
  model?: string;
  /** Product image URL, if known (dashboards display it on the line). */
  imageUrl?: string;
}

/** Payment facts captured at checkout — carried neutrally, mapped per provider. */
export interface FulfillmentPayment {
  methodType?: string;
  /** ISO timestamp the payment completed. */
  completedAt?: string;
  stripeCustomerId?: string;
  stripePaymentIntentId?: string;
  stripeCheckoutSessionId?: string;
}

/** The shipping rate the customer chose (from the ShippingProvider). */
export interface FulfillmentSelectedRate {
  rateId?: string;
  carrier?: string;
  service?: string;
  amountCents?: number;
}

export interface FulfillmentShippingAddress {
  address: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
}

export interface FulfillmentOrder {
  /** Our own unique id — used for idempotency so retries don't duplicate orders. */
  storefrontOrderId: string;
  company: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  lines: FulfillmentLine[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  shipping: FulfillmentShippingAddress;
  payment?: FulfillmentPayment;
  selectedRate?: FulfillmentSelectedRate;
  /** Official Stripe invoice for this order (customer + our records). */
  invoiceUrl?: string;
  invoicePdfUrl?: string;
}

export interface FulfillmentResult {
  ok: boolean;
  /** Provider-side record id (e.g. the Base44 Configuration id) when created. */
  externalId?: string;
  /** True if an order with this storefrontOrderId already existed (idempotent). */
  duplicate?: boolean;
  error?: string;
}

export interface FulfillmentProvider {
  readonly name: string;
  pushOrder(order: FulfillmentOrder): Promise<FulfillmentResult>;
}
