import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";
import { getCatalogProduct } from "@/lib/catalog";
import { getFulfillmentProvider, getOrderNotifier } from "@/lib/providers";
import type { FulfillmentLine, FulfillmentOrder } from "@/lib/providers/fulfillment/types";

export const runtime = "nodejs";

/**
 * Stripe webhook endpoint.
 *
 * Verifies the signature, then on a completed payment rebuilds the order from the
 * session metadata and pushes it into the fulfillment dashboard via the
 * FulfillmentProvider (Base44 today; mock when no Base44 creds). This is the
 * payment-confirmed → fulfillment-intake hop.
 *
 * Contact + shipping come from the checkout metadata (the address the customer
 * confirmed at checkout, prefilled from their saved Stripe details). Stripe's own
 * collected shipping/customer details are used as a fallback.
 */

function shippingFromSession(session: Stripe.Checkout.Session) {
  const md = session.metadata ?? {};
  const details = session.customer_details;
  const line1 = md.ship_street1 || details?.address?.line1 || "";
  const line2 = md.ship_street2 || details?.address?.line2 || "";
  return {
    address: [line1, line2].filter(Boolean).join(", "),
    city: md.ship_city || details?.address?.city || "",
    state: md.ship_state || details?.address?.state || "",
    postalCode: md.ship_zip || details?.address?.postal_code || "",
    country: md.ship_country || details?.address?.country || "US",
  };
}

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
      imageUrl: product.imageUrl,
    });
  }
  if (lines.length === 0) {
    console.warn("[fulfillment] no resolvable line items; skipping push");
    return;
  }

  const shippingCents = Number(md.shipping_cents ?? 0) || 0;
  const totalCents = session.amount_total ?? subtotalCents + shippingCents;

  const contactName =
    md.contact_name || session.customer_details?.name || "Storefront customer";
  const contactEmail =
    md.contact_email || session.customer_details?.email || "";
  const contactPhone = session.customer_details?.phone ?? undefined;

  const idOf = (v: string | { id: string } | null | undefined) =>
    typeof v === "string" ? v : (v?.id ?? undefined);

  // Official invoice (invoice_creation is enabled on the session). Retrieve its
  // downloadable links so we can attach them to the order for our records.
  let invoiceUrl: string | undefined;
  let invoicePdfUrl: string | undefined;
  const invoiceId = idOf(session.invoice);
  if (invoiceId && serverConfig.stripe.enabled) {
    try {
      const stripe = new Stripe(serverConfig.stripe.secretKey);
      const inv = await stripe.invoices.retrieve(invoiceId);
      invoiceUrl = inv.hosted_invoice_url ?? undefined;
      invoicePdfUrl = inv.invoice_pdf ?? undefined;
    } catch (err) {
      console.warn("[fulfillment] could not retrieve invoice:", (err as Error).message);
    }
  }

  const order: FulfillmentOrder = {
    storefrontOrderId,
    company: contactName,
    contactName,
    contactEmail,
    contactPhone,
    lines,
    subtotalCents,
    shippingCents,
    totalCents,
    shipping: shippingFromSession(session),
    payment: {
      methodType: session.payment_method_types?.[0] ?? "card",
      completedAt: new Date().toISOString(),
      stripeCustomerId: idOf(session.customer),
      stripePaymentIntentId: idOf(session.payment_intent),
      stripeCheckoutSessionId: session.id,
    },
    selectedRate: md.ship_rate_id
      ? {
          rateId: md.ship_rate_id,
          carrier: md.ship_carrier,
          service: md.ship_service,
          amountCents: shippingCents,
        }
      : undefined,
    invoiceUrl,
    invoicePdfUrl,
  };

  const provider = getFulfillmentProvider();
  const result = await provider.pushOrder(order);

  if (result.ok) {
    console.log(
      `✅ [fulfillment:${provider.name}] pushed ${storefrontOrderId}` +
        (result.duplicate ? " (already existed)" : ` → ${result.externalId ?? ""}`),
    );
  } else {
    console.error(`❌ [fulfillment:${provider.name}] ${storefrontOrderId}: ${result.error}`);
  }

  // Alert the team in Slack (best-effort; never blocks the order).
  await getOrderNotifier().notifyNewOrder(order);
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
      const session = event.data.object as Stripe.Checkout.Session;
      try {
        if (session.mode === "subscription") {
          // Recurring subscription — Stripe is the billing system of record.
          const md = session.metadata ?? {};
          console.log(
            `🔁 new subscription (${md.cadence_label ?? md.cadence ?? "recurring"}) — ` +
              `${session.customer_details?.email ?? ""}`,
          );
          // If the cart carried shippable items (address collected at checkout), the
          // FIRST shipment still needs fulfilling now. Later cycles are a follow-up
          // (invoice.paid → push a shipment per cycle).
          if (md.items) await pushOrderFromSession(session);
        } else {
          console.log("✅ checkout.session.completed", event.id);
          await pushOrderFromSession(session);
        }
      } catch (err) {
        // Don't fail the webhook (Stripe would retry); log for investigation.
        console.error("[webhook] handler error:", (err as Error).message);
      }
      break;
    }
    default:
      console.log("ℹ️ Unhandled Stripe event", event.type);
  }

  return NextResponse.json({ received: true, verified: true });
}
