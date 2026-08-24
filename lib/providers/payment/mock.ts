import type {
  CreateCheckoutInput,
  CreateSubscriptionInput,
  CreateCartSubscriptionInput,
  CheckoutResult,
  PaymentProvider,
} from "../types";

/**
 * Mock payment provider — used when no Stripe key is configured so the
 * prototype stays fully clickable. Skips straight to the success URL.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly name = "mock";

  async createCheckout(input: CreateCheckoutInput): Promise<CheckoutResult> {
    const sep = input.successUrl.includes("?") ? "&" : "?";
    return {
      url: `${input.successUrl}${sep}mock=1&method=${input.metadata?.selected_method ?? "ach"}`,
      mock: true,
    };
  }

  async createSubscriptionCheckout(
    input: CreateSubscriptionInput,
  ): Promise<CheckoutResult> {
    const sep = input.successUrl.includes("?") ? "&" : "?";
    return { url: `${input.successUrl}${sep}mock=1&sub=1`, mock: true };
  }

  async createCartSubscriptionCheckout(
    input: CreateCartSubscriptionInput,
  ): Promise<CheckoutResult> {
    const sep = input.successUrl.includes("?") ? "&" : "?";
    return { url: `${input.successUrl}${sep}mock=1&sub=1`, mock: true };
  }
}
