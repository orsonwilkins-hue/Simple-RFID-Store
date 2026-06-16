import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";

export const runtime = "nodejs";
// Catalog is mildly dynamic (Stripe-backed, cached); don't statically prerender.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await getCatalog();
    return NextResponse.json({ products });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message, products: [] },
      { status: 500 },
    );
  }
}
