import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { getPaymentProvider } from "@/lib/providers";
import { getCatalogProduct } from "@/lib/catalog";
import { validatePromo } from "@/lib/promo";
import { cadenceByKey } from "@/lib/subscription-cadences";
import type { PaymentMethod } from "@/lib/providers/types";

export const runtime = "nodejs";

interface CheckoutBody {
  items: { productId: string; qty: number }[];
  method: PaymentMethod;
  shippingCents?: number;
  shippingRate?: { rateId?: string; carrier?: string; service?: string };
  promoCode?: string;
  email?: string;
  /** Cart items (by product id) the customer chose to put on subscription. */
  subscribeProductIds?: string[];
  /** Shared billing cadence for all subscribed items (a Stripe constraint). */
  cadence?: string;
  shipping?: {
    name?: string;
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
}

const CARD_SURCHARGE_RATE = 0.03;
const FALLBACK_SHIPPING_CENTS = 1250;
const MAX_SHIPPING_CENTS = 50000; // sanity clamp on client-supplied rate

export async function POST(req: Request) {
  let body: CheckoutBody;
  try {
    body = (await req.json()) as CheckoutBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  // SECURITY: never trust client-sent prices. Recompute everything server-side
  // from our own catalog. Client values are display-only.
  const subscribeIds = new Set(
    Array.isArray(body.subscribeProductIds) ? body.subscribeProductIds : [],
  );
  let subtotalCents = 0;
  // Compact [productId, qty] pairs carried in session metadata so the webhook can
  // rebuild the FIRST shipment (with Stripe ids + fulfillment buckets) and push it.
  const pairs: [string, number][] = [];
  // Non-subscribed goods (one-time) vs subscribed goods (recurring).
  const oneTimeGoods: { name: string; unitAmountCents: number; qty: number }[] = [];
  const recurringGoods: {
    productName: string;
    stripeProductId?: string;
    unitAmountCents: number;
    qty: number;
  }[] = [];
  for (const item of items) {
    const product = await getCatalogProduct(item.productId);
    if (!product) continue;
    const qty = Math.max(1, Math.min(999, Math.floor(item.qty)));
    subtotalCents += product.priceCents * qty;
    pairs.push([item.productId, qty]);
    // Only consumables can be subscribed.
    const isSub =
      subscribeIds.has(item.productId) &&
      (product.category === "labels" || product.category === "ribbons");
    if (isSub) {
      recurringGoods.push({
        productName: product.name,
        stripeProductId: product.stripeProductId,
        unitAmountCents: product.priceCents,
        qty,
      });
    } else {
      oneTimeGoods.push({ name: product.name, unitAmountCents: product.priceCents, qty });
    }
  }
  if (pairs.length === 0) {
    return NextResponse.json({ error: "No valid items" }, { status: 400 });
  }

  // Our own order id (also used for fulfillment idempotency). App runtime, so
  // Date.now()/Math.random are fine here.
  const storefrontOrderId =
    "SR-" +
    Date.now().toString(36).toUpperCase() +
    Math.random().toString(36).slice(2, 5).toUpperCase();

  // Stripe metadata values cap at 500 chars — trim line items if a cart is huge.
  let itemsJson = JSON.stringify(pairs);
  while (itemsJson.length > 480 && pairs.length > 1) {
    pairs.pop();
    itemsJson = JSON.stringify(pairs);
  }

  // Shipping: use the customer-selected rate, clamped for safety. In Phase 2 the
  // rate is re-fetched/verified server-side by id rather than trusting the amount.
  const shippingCents =
    typeof body.shippingCents === "number" && body.shippingCents >= 0
      ? Math.min(Math.round(body.shippingCents), MAX_SHIPPING_CENTS)
      : FALLBACK_SHIPPING_CENTS;

  // Payment-method TYPE chosen on our page (not the card details). Card carries a
  // 3% processing fee; ACH/bank does not. Recompute server-side, never trust client.
  const method: PaymentMethod =
    body.method === "ach" || body.method === "wire" ? body.method : "card";

  // Re-validate any promo code on the server (never trust a client-sent discount).
  const promo = validatePromo(body.promoCode ?? "", subtotalCents);

  // 3% card fee on the post-discount goods total (card only).
  const discountedSubtotal = Math.max(
    0,
    subtotalCents - (promo.valid ? promo.discountCents : 0),
  );
  const surchargeCents =
    method === "card" ? Math.round(discountedSubtotal * CARD_SURCHARGE_RATE) : 0;

  // One-time lines = non-subscribed goods + shipping + card fee (billed once; on a
  // subscription order these ride the first invoice).
  const oneTimeLines = [...oneTimeGoods];
  oneTimeLines.push({ name: "Shipping", unitAmountCents: shippingCents, qty: 1 });
  if (surchargeCents > 0) {
    oneTimeLines.push({
      name: "Credit card processing fee (3%)",
      unitAmountCents: surchargeCents,
      qty: 1,
    });
  }

  const baseUrl = serverConfig.app.baseUrl;

  // Contact + shipping carried in metadata so the webhook can build a real order
  // (retires the SAMPLE_USER/placeholder-address fallback). Kept as short scalar
  // keys — each Stripe metadata value caps at 500 chars.
  const ship = body.shipping ?? {};
  const email = (body.email ?? "").trim();
  const shippingMeta: Record<string, string> = {
    contact_email: email.slice(0, 200),
    contact_name: (ship.name ?? "").slice(0, 200),
    ship_street1: (ship.street1 ?? "").slice(0, 200),
    ship_street2: (ship.street2 ?? "").slice(0, 200),
    ship_city: (ship.city ?? "").slice(0, 100),
    ship_state: (ship.state ?? "").slice(0, 50),
    ship_zip: (ship.postalCode ?? "").slice(0, 20),
    ship_country: (ship.country ?? "US").slice(0, 2),
    ship_rate_id: (body.shippingRate?.rateId ?? "").slice(0, 200),
    ship_carrier: (body.shippingRate?.carrier ?? "").slice(0, 100),
    ship_service: (body.shippingRate?.service ?? "").slice(0, 100),
  };

  const commonMetadata: Record<string, string> = {
    selected_method: method,
    storefront_order_id: storefrontOrderId,
    items: itemsJson,
    shipping_cents: String(shippingCents),
    ...shippingMeta,
  };
  const discountCents = promo.valid ? promo.discountCents : 0;
  const isSubscriptionOrder = recurringGoods.length > 0;

  try {
    const provider = getPaymentProvider();
    let result;
    if (isSubscriptionOrder) {
      // Mixed cart: subscribed items recur (one shared cadence); everything else +
      // shipping + fee bills on the first invoice. The first shipment is still
      // fulfilled via the webhook (metadata carries all items).
      const cadence = cadenceByKey(body.cadence);
      result = await provider.createCartSubscriptionCheckout({
        recurringLines: recurringGoods,
        oneTimeLines,
        interval: cadence.interval,
        intervalCount: cadence.intervalCount,
        discountCents,
        discountLabel: promo.label,
        customerEmail: email || undefined,
        successUrl: `${baseUrl}/order/success?sub=1&session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${baseUrl}/checkout`,
        metadata: {
          ...commonMetadata,
          is_subscription: "1",
          cadence: cadence.key,
          cadence_label: cadence.label,
        },
      });
    } else {
      result = await provider.createCheckout({
        lines: oneTimeLines,
        method,
        discountCents,
        discountLabel: promo.label,
        customerEmail: email || undefined,
        successUrl: `${baseUrl}/order/success?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${baseUrl}/checkout`,
        metadata: commonMetadata,
      });
    }
    return NextResponse.json({ url: result.url, mock: result.mock });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
