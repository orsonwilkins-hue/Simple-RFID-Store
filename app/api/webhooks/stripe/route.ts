import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";
import { getCatalogProduct } from "@/lib/catalog";
import { getFulfillmentProvider } from "@/lib/providers";
import { SAMPLE_USER } from "@/lib/sample-data";
import type { FulfillmentLine } from "@/lib/providers/fulfillment/types";

export const runtime = "nodejs";

/**
 * Stripe webhook endpoint.
 *
 * Verifies the signature, then on a completed payment rebuilds the order from the
 * session metadata and pushes it into the fulfillment dashboard via the
 * FulfillmentProvider (Base44 today; mock when no Base44 creds). This is the
 * payment-confirmed → fulfillment-intake hop.
 *
 * NOTE: customer + shipping are still a placeholder (SAMPLE_USER + a fixed
 * address) until the account/auth foundation exists. Catalog data (names, prices,
 * Stripe ids, fulfillment buckets) is real.
 */

const PLACEHOLDER_SHIPPING = {
  address: "1842 Market Street, Suite 200",
  city: "Denver",
  state: "CO",
  postalCode: "80202",
  country: "US",
};

async function pushOrderFromSession(session: Stripe.Checkout.Session) {
  const md = session.metadata ?? {};
  const storefrontOrderId = md.storefront_order_id;
  if (!storefrontOrderId) {
    console.warn("[fulfillment] session has no storefront_order_id; skipping");
    return;
  }

  let pairs: [string, number][] = [];
  try {
    pairs = JSON.parse(md.items ?? "[]");
  } catch {
    console.warn("[fulfillment] could not parse items metadata");
  }

  const lines: FulfillmentLine[] = [];
  let subtotalCents = 0;
  for (const [productId, qty] of pairs) {
    const product = await getCatalogProduct(productId);
    if (!product) continue;
    subtotalCents += product.priceCents * qty;
    lines.push({
      kind: product.fulfillmentKind ?? "label",
      name: product.name,
      sku: product.sku,
      qty,
      unitAmountCents: product.priceCents,
      stripeProductId: product.stripeProductId,
      stripePriceId: product.stripePriceId,
    });
  }
  if (lines.length === 0) {
    console.warn("[fulfillment] no resolvable line items; skipping push");
    return;
  }

  const shippingCents = Number(md.shipping_cents ?? 0) || 0;
  const totalCents = session.amount_total ?? subtotalCents + shippingCents;

  const provider = getFulfillmentProvider();
  const result = await provider.pushOrder({
    storefrontOrderId,
    company: SAMPLE_USER.company,
    contactName: SAMPLE_USER.name,
    contactEmail: SAMPLE_USER.email,
    lines,
    subtotalCents,
    shippingCents,
    totalCents,
    shipping: PLACEHOLDER_SHIPPING,
  });

  if (result.ok) {
    console.log(
      `✅ [fulfillment:${provider.name}] pushed ${storefrontOrderId}` +
        (result.duplicate ? " (already existed)" : ` → ${result.externalId ?? ""}`),
    );
  } else {
    console.error(`❌ [fulfillment:${provider.name}] ${storefrontOrderId}: ${result.error}`);
  }
}

export async function POST(req: Request) {
  const secret = serverConfig.stripe.webhookSecret;
  const signature = req.headers.get("stripe-signature");
  const payload = await req.text();

  // Without a webhook secret configured we can't verify — acknowledge and skip.
  if (!secret || !signature || !serverConfig.stripe.enabled) {
    return NextResponse.json({ received: true, verified: false });
  }

  let event: Stripe.Event;
  try {
    const stripe = new Stripe(serverConfig.stripe.secretKey);
    event = stripe.webhooks.constructEvent(payload, signature, secret);
  } catch (err) {
    return NextResponse.json(
      { error: `Signature verification failed: ${(err as Error).message}` },
      { status: 400 },
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      console.log("✅ checkout.session.completed", event.id);
      try {
        await pushOrderFromSession(event.data.object as Stripe.Checkout.Session);
      } catch (err) {
        // Don't fail the webhook (Stripe would retry); log for investigation.
        console.error("[fulfillment] push error:", (err as Error).message);
      }
      break;
    }
    default:
      console.log("ℹ️ Unhandled Stripe event", event.type);
  }

  return NextResponse.json({ received: true, verified: true });
}
