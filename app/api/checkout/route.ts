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
  shippingRate?: { rateId?: string; carrier?: string; service?: string };
  promoCode?: string;
  email?: string;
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
  if (surchargeCents > 0) {
    lines.push({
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

  try {
    const provider = getPaymentProvider();
    const result = await provider.createCheckout({
      lines,
      method,
      discountCents: promo.valid ? promo.discountCents : 0,
      discountLabel: promo.label,
      customerEmail: email || undefined,
      successUrl: `${baseUrl}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${baseUrl}/checkout`,
      metadata: {
        selected_method: method,
        storefront_order_id: storefrontOrderId,
        items: itemsJson,
        shipping_cents: String(shippingCents),
        ...shippingMeta,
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
