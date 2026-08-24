/**
 * Provider interfaces (portability layer).
 *
 * All external systems sit behind these interfaces so business logic never
 * imports a vendor SDK directly. This lets us (a) ship Stripe-only today,
 * (b) run in mock mode with no credentials, and (c) swap or add providers later
 * without touching feature code — the "no lock-in" requirement from the plan.
 */

export interface CartLine {
  productId: string;
  qty: number;
}

export type PaymentMethod = "ach" | "card" | "wire";

export interface CheckoutResult {
  /** URL to redirect the customer to (hosted checkout or mock success). */
  url: string;
  /** True when no real payment provider was configured (mock mode). */
  mock: boolean;
}

export interface CreateCheckoutInput {
  lines: { name: string; unitAmountCents: number; qty: number }[];
  method: PaymentMethod;
  successUrl: string;
  cancelUrl: string;
  /** Optional order-level discount (validated server-side before reaching here). */
  discountCents?: number;
  discountLabel?: string;
  /** Prefills the hosted checkout + associates the payment with this customer. */
  customerEmail?: string;
  metadata?: Record<string, string>;
}

/** A recurring (subscription) checkout — e.g. labels on auto-ship. Any cadence is
 * supported by combining a base unit with a count (e.g. month×3 = quarterly). */
export interface CreateSubscriptionInput {
  productName: string;
  /** Existing Stripe product id — keeps the subscription tied to the real catalog item. */
  stripeProductId?: string;
  unitAmountCents: number;
  qty: number;
  interval: "day" | "week" | "month" | "year";
  intervalCount: number;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

/** One recurring line in a mixed cart-subscription checkout. */
export interface CartSubscriptionLine {
  productName: string;
  stripeProductId?: string;
  unitAmountCents: number;
  qty: number;
}

/**
 * A single checkout that mixes recurring (subscribed) items with one-time items
 * (non-subscribed goods + shipping + fees). All recurring items share one cadence
 * (a Stripe constraint); one-time items are billed on the first invoice.
 */
export interface CreateCartSubscriptionInput {
  recurringLines: CartSubscriptionLine[];
  oneTimeLines: { name: string; unitAmountCents: number; qty: number }[];
  interval: "day" | "week" | "month" | "year";
  intervalCount: number;
  discountCents?: number;
  discountLabel?: string;
  customerEmail?: string;
  successUrl: string;
  cancelUrl: string;
  metadata?: Record<string, string>;
}

export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutResult>;
  /** Starts a recurring subscription checkout (single product auto-ship). */
  createSubscriptionCheckout(input: CreateSubscriptionInput): Promise<CheckoutResult>;
  /** Mixed cart: some items subscribed (one shared cadence) + one-time items. */
  createCartSubscriptionCheckout(
    input: CreateCartSubscriptionInput,
  ): Promise<CheckoutResult>;
}

/* ── Stubs below are intentionally thin; fleshed out in later phases ──────── */

export interface ShippingRate {
  carrier: string;
  service: string;
  amountCents: number;
  estDays?: number;
  /** Provider-native rate id (e.g. Shippo rate object_id) for buying the label later. */
  rateId?: string;
}

/** A shipping destination. Full address enables accurate live rating; postalCode
 * alone still works for a rough estimate. */
export interface ShippingDestination {
  name?: string;
  street1?: string;
  street2?: string;
  city?: string;
  state?: string;
  postalCode: string;
  country?: string;
}

export interface ShippingProvider {
  readonly name: string;
  getRates(input: {
    to: ShippingDestination;
    lines: CartLine[];
  }): Promise<ShippingRate[]>;
}
