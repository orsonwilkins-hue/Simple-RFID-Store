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
  metadata?: Record<string, string>;
}

export interface PaymentProvider {
  readonly name: string;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutResult>;
}

/* ── Stubs below are intentionally thin; fleshed out in later phases ──────── */

export interface ShippingRate {
  carrier: string;
  service: string;
  amountCents: number;
  estDays?: number;
}

export interface ShippingProvider {
  readonly name: string;
  getRates(input: {
    toPostalCode: string;
    lines: CartLine[];
  }): Promise<ShippingRate[]>;
}
