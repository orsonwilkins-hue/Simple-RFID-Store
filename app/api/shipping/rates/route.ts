import { NextResponse } from "next/server";
import { getShippingProvider } from "@/lib/providers";

export const runtime = "nodejs";

interface RatesBody {
  items: { productId: string; qty: number }[];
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

  try {
    const provider = getShippingProvider();
    const rates = await provider.getRates({
      toPostalCode: body.toPostalCode ?? "80202",
      lines: items.map((i) => ({ productId: i.productId, qty: i.qty })),
    });
    return NextResponse.json({ rates, provider: provider.name });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
