import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";
import { getSession } from "@/lib/auth";
import { cadenceByKey } from "@/lib/subscription-cadences";

export const runtime = "nodejs";

/**
 * Changes the billing cycle of one of the signed-in user's subscriptions. Creates a
 * new recurring price (same amount + product, new interval) and swaps the
 * subscription item onto it. This is how a customer moves a single item off the
 * shared checkout cadence later — the "manage it in the subscription view" promise.
 */
export async function POST(req: Request) {
  const user = await getSession();
  if (!user?.email || !serverConfig.stripe.enabled) {
    return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  }

  let subscriptionId: string;
  let cadenceKey: string;
  try {
    ({ subscriptionId, cadence: cadenceKey } = (await req.json()) as {
      subscriptionId: string;
      cadence: string;
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (!subscriptionId || !cadenceKey) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  try {
    const stripe = new Stripe(serverConfig.stripe.secretKey);
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    const customer = await stripe.customers.retrieve(sub.customer as string);
    const email = (customer as Stripe.Customer).email ?? "";
    if (email.toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json({ error: "Not your subscription" }, { status: 403 });
    }

    const cadence = cadenceByKey(cadenceKey);
    const item = sub.items.data[0];
    const price = item.price;
    const productId =
      typeof price.product === "string" ? price.product : price.product.id;

    const newPrice = await stripe.prices.create({
      currency: price.currency,
      unit_amount: price.unit_amount ?? 0,
      recurring: { interval: cadence.interval, interval_count: cadence.intervalCount },
      product: productId,
    });

    await stripe.subscriptions.update(subscriptionId, {
      items: [{ id: item.id, price: newPrice.id }],
      proration_behavior: "none",
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
