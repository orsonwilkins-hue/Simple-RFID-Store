import "server-only";
import Stripe from "stripe";
import type {
  CreateCheckoutInput,
  CreateSubscriptionInput,
  CreateCartSubscriptionInput,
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

    // The customer picks the payment-method TYPE on our page (so we can apply the
    // card fee), then enters the actual details securely on Stripe's hosted page.
    // Restrict Stripe to the chosen type: card → card; ach → US bank (no fee).
    const paymentMethodTypes: Stripe.Checkout.SessionCreateParams.PaymentMethodType[] =
      input.method === "ach" ? ["us_bank_account"] : ["card"];

    const session = await this.stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: paymentMethodTypes,
      line_items: input.lines.map((l) => ({
        quantity: l.qty,
        price_data: {
          currency: "usd",
          unit_amount: l.unitAmountCents,
          product_data: { name: l.name },
        },
      })),
      discounts,
      // Generate an official, downloadable invoice for every purchase — the
      // customer gets it for their records and it lives in our Stripe account too.
      invoice_creation: { enabled: true },
      // Prefill + associate the payment with this customer (so Stripe keeps their
      // details on file — the basis for "recognise a returning customer" later).
      customer_email: input.customerEmail || undefined,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: input.metadata,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url, mock: false };
  }

  async createSubscriptionCheckout(
    input: CreateSubscriptionInput,
  ): Promise<CheckoutResult> {
    // Recurring price built inline (no pre-created price needed → any cadence).
    // Tie it to the existing Stripe product when we have its id so subscriptions
    // stay under the real catalog item; otherwise create an ad-hoc product by name.
    const priceData: Stripe.Checkout.SessionCreateParams.LineItem.PriceData = {
      currency: "usd",
      unit_amount: input.unitAmountCents,
      recurring: { interval: input.interval, interval_count: input.intervalCount },
      ...(input.stripeProductId
        ? { product: input.stripeProductId }
        : { product_data: { name: input.productName } }),
    };

    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ quantity: input.qty, price_data: priceData }],
      customer_email: input.customerEmail || undefined,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: input.metadata,
      subscription_data: input.metadata ? { metadata: input.metadata } : undefined,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url, mock: false };
  }

  async createCartSubscriptionCheckout(
    input: CreateCartSubscriptionInput,
  ): Promise<CheckoutResult> {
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

    const recurring = { interval: input.interval, interval_count: input.intervalCount };
    const line_items: Stripe.Checkout.SessionCreateParams.LineItem[] = [
      // Recurring (subscribed) items — billed every cycle.
      ...input.recurringLines.map((l) => ({
        quantity: l.qty,
        price_data: {
          currency: "usd",
          unit_amount: l.unitAmountCents,
          recurring,
          ...(l.stripeProductId
            ? { product: l.stripeProductId }
            : { product_data: { name: l.productName } }),
        },
      })),
      // One-time items (non-subscribed goods, shipping, fees) — first invoice only.
      ...input.oneTimeLines.map((l) => ({
        quantity: l.qty,
        price_data: {
          currency: "usd",
          unit_amount: l.unitAmountCents,
          product_data: { name: l.name },
        },
      })),
    ];

    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      line_items,
      discounts,
      customer_email: input.customerEmail || undefined,
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      metadata: input.metadata,
      subscription_data: input.metadata ? { metadata: input.metadata } : undefined,
    });
    if (!session.url) throw new Error("Stripe did not return a checkout URL");
    return { url: session.url, mock: false };
  }
}
