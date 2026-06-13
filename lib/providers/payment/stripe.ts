import "server-only";
import Stripe from "stripe";
import type {
  CreateCheckoutInput,
  CheckoutResult,
  PaymentProvider,
} from "../types";

/** Real Stripe Checkout provider (test or live mode, per the key supplied). */
export class StripePaymentProvider implements PaymentProvider {
  readonly name = "stripe";
  private stripe: Stripe;

  constructor(secretKey: string) {
    this.stripe = new Stripe(secretKey);
  }

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutResult> {
    // Apply an order-level discount as a one-time Stripe coupon (the correct way;
    // Stripe disallows negative line items).
    let discounts: Stripe.Checkout.SessionCreateParams.Discount[] | undefined;
    if (input.discountCents && input.discountCents > 0) {
      const coupon = await this.stripe.coupons.create({
        amount_off: input.discountCents,
        currency: "usd",
        duration: "once",
        name: input.discountLabel ?? "Discount",
      });
      discounts = [{ coupon: coupon.id }];
    }

    const session = await this.stripe.checkout.sessions.create({
      mode: "payment",
      // Prototype uses card (works with Stripe test cards). The chosen method is
      // recorded in metadata; ACH/wire get wired properly in Phase 3.
      payment_method_types: ["card"],
      line_items: input.lines.map((l) => ({
        quantity: l.qty,
        price_data: {
          currency: "usd",
          unit_amount: l.unitAmountCents,
          product_data: { name: l.name },
        },
      })),
      discounts,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: input.metadata,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url, mock: false };
  }
}
