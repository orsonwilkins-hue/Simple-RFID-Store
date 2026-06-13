import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";

export const runtime = "nodejs";

/**
 * Stripe webhook endpoint (Phase 1 stub).
 *
 * Demonstrates the secure pattern we'll build on: verify the signature, then
 * react to events (checkout.session.completed → order.paid). In later phases
 * this drives QBO sync, SimpleRFID provisioning, fulfillment intake, etc.,
 * all idempotently.
 */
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
    case "checkout.session.completed":
      // TODO (Phase 2/3): emit order.paid → fulfillment intake + QBO + provisioning.
      console.log("✅ checkout.session.completed", event.id);
      break;
    default:
      console.log("ℹ️ Unhandled Stripe event", event.type);
  }

  return NextResponse.json({ received: true, verified: true });
}
