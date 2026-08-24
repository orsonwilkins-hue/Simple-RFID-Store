import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";
import { getPaymentProvider } from "@/lib/providers";
import { getCatalogProduct } from "@/lib/catalog";

export const runtime = "nodejs";

interface Body {
  productId: string;
  qty?: number;
  interval?: "month" | "quarter";
  email?: string;
}

/**
 * Starts a recurring subscription checkout for a consumable (labels/ribbons on
 * auto-ship). Price is recomputed server-side from the Stripe catalog — never
 * trust a client-sent amount.
 */
export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const product = await getCatalogProduct(body.productId);
  if (!product) {
    return NextResponse.json({ error: "Unknown product" }, { status: 400 });
  }
  // Only consumables can be subscribed.
  if (!(product.category === "labels" || product.category === "ribbons")) {
    return NextResponse.json(
      { error: "This product is not available on subscription" },
      { status: 400 },
    );
  }

  const qty = Math.max(1, Math.min(999, Math.floor(body.qty ?? 1)));
  const interval = body.interval === "quarter" ? "quarter" : "month";
  const baseUrl = serverConfig.app.baseUrl;

  try {
    const provider = getPaymentProvider();
    const result = await provider.createSubscriptionCheckout({
      productName: product.name,
      unitAmountCents: product.priceCents,
      qty,
      interval,
      customerEmail: (body.email ?? "").trim() || undefined,
      successUrl: `${baseUrl}/order/success?sub=1&session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${baseUrl}/products/${product.id}`,
      metadata: {
        kind: "subscription",
        product_id: product.id,
        product_name: product.name.slice(0, 200),
        interval,
        qty: String(qty),
      },
    });
    return NextResponse.json({ url: result.url, mock: result.mock });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
