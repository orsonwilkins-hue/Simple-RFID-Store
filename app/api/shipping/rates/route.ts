import { NextResponse } from "next/server";
import { getShippingProvider } from "@/lib/providers";

export const runtime = "nodejs";

interface RatesBody {
  items: { productId: string; qty: number }[];
  to?: {
    name?: string;
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  /** Back-compat: a bare postal code still works for a rough estimate. */
  toPostalCode?: string;
}

export async function POST(req: Request) {
  let body: RatesBody;
  try {
    body = (await req.json()) as RatesBody;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ rates: [] });
  }

  const postalCode = body.to?.postalCode ?? body.toPostalCode;
  if (!postalCode) {
    // No destination yet — nothing to rate against. Empty list, not an error.
    return NextResponse.json({ rates: [] });
  }

  try {
    const provider = getShippingProvider();
    const rates = await provider.getRates({
      to: {
        name: body.to?.name,
        street1: body.to?.street1,
        street2: body.to?.street2,
        city: body.to?.city,
        state: body.to?.state,
        postalCode,
        country: body.to?.country ?? "US",
      },
      lines: items.map((i) => ({ productId: i.productId, qty: i.qty })),
    });
    return NextResponse.json({ rates, provider: provider.name });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
