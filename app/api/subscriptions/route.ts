import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

/**
 * The signed-in user's real Stripe subscriptions (labels on auto-ship, etc.).
 * Keyed to the SSO identity's email → Stripe customer. Stripe is the source of
 * truth; we read it live rather than storing a copy.
 */
export async function GET() {
  const user = await getSession();
  if (!user?.email || !serverConfig.stripe.enabled) {
    return NextResponse.json({ subscriptions: [], signedIn: Boolean(user) });
  }

  try {
    const stripe = new Stripe(serverConfig.stripe.secretKey);
    const customers = await stripe.customers.list({ email: user.email, limit: 10 });
    const subscriptions: unknown[] = [];

    for (const customer of customers.data) {
      const list = await stripe.subscriptions.list({
        customer: customer.id,
        status: "all",
        limit: 20,
      });
      for (const s of list.data) {
        if (s.status === "canceled" || s.status === "incomplete_expired") continue;
        const item = s.items.data[0];
        const price = item?.price;
        subscriptions.push({
          id: s.id,
          productName: s.metadata?.product_name ?? "Consumable subscription",
          unitAmountCents: price?.unit_amount ?? 0,
          qty: item?.quantity ?? 1,
          interval: price?.recurring?.interval ?? "month",
          intervalCount: price?.recurring?.interval_count ?? 1,
          currentPeriodEnd: s.current_period_end,
          status: s.status,
          cancelAtPeriodEnd: s.cancel_at_period_end,
        });
      }
    }
    return NextResponse.json({ subscriptions, signedIn: true });
  } catch (err) {
    console.error("[subscriptions] list failed:", (err as Error).message);
    return NextResponse.json({ subscriptions: [], signedIn: true });
  }
}
