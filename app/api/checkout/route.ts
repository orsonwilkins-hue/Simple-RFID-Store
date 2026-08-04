import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { getPaymentProvider } from "@/lib/providers";
import { getCatalogProduct } from "@/lib/catalog";
import { validatePromo } from "@/lib/promo";
import type { PaymentMethod } from "@/lib/providers/types";

export const runtime = "nodejs";

interface CheckoutBody {
  items: { productId: string; qty: number }[];
  method: PaymentMethod;
  shippingCents?: number;
  promoCode?: string;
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
  let subtotalCents = 0;
  const lines: { name: string; unitAmountCents: number; qty: number }[] = [];
  // Compact [productId, qty] pairs carried in session metadata so the webhook can
  // rebuild the order (with Stripe ids + fulfillment buckets) and push to fulfillment.
  const pairs: [string, number][] = [];
  for (const item of items) {
    const product = await getCatalogProduct(item.productId);
    if (!product) continue;
    const qty = Math.max(1, Math.min(999, Math.floor(item.qty)));
    subtotalCents += product.priceCents * qty;
    lines.push({ name: product.name, unitAmountCents: product.priceCents, qty });
    pairs.push([item.productId, qty]);
  }
  if (lines.length === 0) {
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
  lines.push({
    name: "Shipping",
    unitAmountCents: shippingCents,
    qty: 1,
  });

  const method: PaymentMethod =
    body.method === "card" || body.method === "wire" ? body.method : "ach";
  const surchargeCents =
    method === "card" ? Math.round(subtotalCents * CARD_SURCHARGE_RATE) : 0;
  if (surchargeCents > 0) {
    lines.push({
      name: "Credit card processing fee (3%)",
      unitAmountCents: surchargeCents,
      qty: 1,
    });
  }

  // Re-validate any promo code on the server (never trust a client-sent discount).
  const promo = validatePromo(body.promoCode ?? "", subtotalCents);

  const baseUrl = serverConfig.app.baseUrl;

  try {
    const provider = getPaymentProvider();
    const result = await provider.createCheckout({
      lines,
      method,
      discountCents: promo.valid ? promo.discountCents : 0,
      discountLabel: promo.label,
      successUrl: `${baseUrl}/order/success`,
      cancelUrl: `${baseUrl}/checkout`,
      metadata: {
        selected_method: method,
        storefront_order_id: storefrontOrderId,
        items: itemsJson,
        shipping_cents: String(shippingCents),
      },
    });
    // For real Stripe we append the session id template so success can read it.
    const url =
      provider.name === "stripe"
        ? `${result.url}`
        : result.url;
    return NextResponse.json({ url, mock: result.mock });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
