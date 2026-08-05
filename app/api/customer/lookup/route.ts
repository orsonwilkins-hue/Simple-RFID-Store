import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";

export const runtime = "nodejs";

/**
 * Interim identity bridge (until SSO lands): given an email, find the matching
 * Stripe customer and return their last-used shipping address so the store can
 * prefill it — "Is this still the right address?" — instead of asking the customer
 * to retype what Stripe already has from paying through the quote tool.
 *
 * When SSO is wired, the caller stops sending a typed email and instead uses the
 * logged-in user's identity; this same lookup (by customer id/email) still applies.
 */

interface LookupBody {
  email?: string;
}

interface SavedAddress {
  name?: string;
  street1?: string;
  street2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

function toSaved(
  name: string | null | undefined,
  addr: Stripe.Address | null | undefined,
): SavedAddress | null {
  if (!addr || !addr.postal_code) return null;
  return {
    name: name ?? undefined,
    street1: addr.line1 ?? undefined,
    street2: addr.line2 ?? undefined,
    city: addr.city ?? undefined,
    state: addr.state ?? undefined,
    postalCode: addr.postal_code ?? undefined,
    country: addr.country ?? "US",
  };
}

export async function POST(req: Request) {
  let body: LookupBody;
  try {
    body = (await req.json()) as LookupBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return NextResponse.json({ found: false });
  }
  // No Stripe configured → nothing to look up; UI falls back to a blank form.
  if (!serverConfig.stripe.enabled) {
    return NextResponse.json({ found: false });
  }

  try {
    const stripe = new Stripe(serverConfig.stripe.secretKey);
    const customers = await stripe.customers.list({ email, limit: 1 });
    const customer = customers.data[0];
    if (!customer) {
      return NextResponse.json({ found: false });
    }

    // Prefer the customer's saved shipping; fall back to their billing address.
    let shipping =
      toSaved(customer.shipping?.name, customer.shipping?.address) ??
      toSaved(customer.name, customer.address);

    // If nothing on the customer object, check their most recent completed
    // checkout session for a collected shipping address.
    if (!shipping) {
      const sessions = await stripe.checkout.sessions.list({
        customer: customer.id,
        limit: 3,
      });
      for (const s of sessions.data) {
        const sc = s.customer_details;
        const shipped = toSaved(
          sc?.name,
          (s.collected_information?.shipping_details?.address ??
            sc?.address) as Stripe.Address | null | undefined,
        );
        if (shipped) {
          shipping = shipped;
          break;
        }
      }
    }

    return NextResponse.json({
      found: true,
      name: customer.name ?? customer.shipping?.name ?? undefined,
      shipping: shipping ?? undefined,
    });
  } catch (err) {
    console.error("[customer/lookup] failed:", (err as Error).message);
    // Fail soft — the UI just shows a blank address form.
    return NextResponse.json({ found: false });
  }
}
