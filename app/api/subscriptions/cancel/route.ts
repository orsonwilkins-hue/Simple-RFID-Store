import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * Cancels one of the signed-in user's subscriptions at period end (they keep it
 * through the period they've paid for). Verifies the subscription belongs to a
 * Stripe customer with the user's email before touching it.
 */
export async function POST(req: Request) {
  const user = await getSession();
  if (!user?.email || !serverConfig.stripe.enabled) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  let subscriptionId: string;
  try {
    ({ subscriptionId } = (await req.json()) as { subscriptionId: string });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (!subscriptionId) {
    return NextResponse.json({ error: "Missing subscriptionId" }, { status: 400 });
  }

  try {
    const stripe = new Stripe(serverConfig.stripe.secretKey);
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    const customer = await stripe.customers.retrieve(sub.customer as string);
    const email = (customer as Stripe.Customer).email ?? "";
    if (email.toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json({ error: "Not your subscription" }, { status: 403 });
    }

    const updated = await stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true,
    });
    return NextResponse.json({ ok: true, cancelAtPeriodEnd: updated.cancel_at_period_end });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
