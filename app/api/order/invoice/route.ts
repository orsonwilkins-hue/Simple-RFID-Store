import { NextResponse } from "next/server";
import Stripe from "stripe";
import { serverConfig } from "@/lib/config";

export const runtime = "nodejs";

/**
 * Returns the official invoice links for a completed checkout session, so the
 * order-success page can offer the customer a downloadable invoice right after
 * payment. Invoice generation (invoice_creation) is enabled on the session.
 */
export async function GET(req: Request) {
  const sessionId = new URL(req.url).searchParams.get("session_id");
  if (!sessionId || !serverConfig.stripe.enabled) {
    return NextResponse.json({ ready: false });
  }
  try {
    const stripe = new Stripe(serverConfig.stripe.secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["invoice"],
    });
    const invoice = session.invoice as Stripe.Invoice | null;
    return NextResponse.json({
      ready: Boolean(invoice?.hosted_invoice_url),
      invoiceUrl: invoice?.hosted_invoice_url ?? null,
      invoicePdfUrl: invoice?.invoice_pdf ?? null,
      amountTotalCents: session.amount_total ?? null,
      email: session.customer_details?.email ?? null,
    });
  } catch {
    return NextResponse.json({ ready: false });
  }
}
