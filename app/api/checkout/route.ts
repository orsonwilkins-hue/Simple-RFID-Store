import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";
import { getProduct } from "@/lib/sample-data";

export const runtime = "nodejs";

interface CheckoutBody {
  items: { productId: string; qty: number }[];
  method: "ach" | "card" | "wire";
  shippingCents: number;
  surchargeCents: number;
}

const CARD_SURCHARGE_RATE = 0.03;
const FLAT_SHIPPING_CENTS = 1250;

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

  // SECURITY: never trust client-sent prices. Recompute every amount on the
  // server from our own catalog. The client values are display-only.
  let subtotalCents = 0;
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
  for (const item of items) {
    const product = getProduct(item.productId);
    if (!product) continue;
    const qty = Math.max(1, Math.min(999, Math.floor(item.qty)));
    subtotalCents += product.priceCents * qty;
    lineItems.push({
      quantity: qty,
      price_data: {
        currency: "usd",
        unit_amount: product.priceCents,
        product_data: { name: product.name },
      },
    });
  }

  if (lineItems.length === 0) {
    return NextResponse.json({ error: "No valid items" }, { status: 400 });
  }

  // Shipping (flat sample estimate for the prototype).
  lineItems.push({
    quantity: 1,
    price_data: {
      currency: "usd",
      unit_amount: FLAT_SHIPPING_CENTS,
      product_data: { name: "Shipping (estimate)" },
    },
  });

  // Card surcharge — only for card, recomputed server-side.
  const method = body.method === "card" || body.method === "wire" ? body.method : "ach";
  const surchargeCents =
    method === "card" ? Math.round(subtotalCents * CARD_SURCHARGE_RATE) : 0;
  if (surchargeCents > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "usd",
        unit_amount: surchargeCents,
        product_data: { name: "Credit card processing fee (3%)" },
      },
    });
  }

  const baseUrl = serverConfig.app.baseUrl;

  // No Stripe key configured → mock checkout so the prototype is still clickable.
  if (!serverConfig.stripe.enabled) {
    return NextResponse.json({
      url: `${baseUrl}/order/success?mock=1&method=${method}`,
      mock: true,
    });
  }

  try {
    const stripe = new Stripe(serverConfig.stripe.secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      // For the prototype we use card (works with Stripe test cards). The chosen
      // method is recorded in metadata; Phase 3 wires ACH/wire properly.
      payment_method_types: ["card"],
      line_items: lineItems,
      success_url: `${baseUrl}/order/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout`,
      metadata: { selected_method: method },
    });
    return NextResponse.json({ url: session.url });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 },
    );
  }
}
