import { NextResponse } from "next/server";
import { validatePromo } from "@/lib/promo";

export const runtime = "nodejs";

export async function POST(req: Request) {
  let body: { code?: string; subtotalCents?: number };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const subtotal =
    typeof body.subtotalCents === "number" && body.subtotalCents >= 0
      ? body.subtotalCents
      : 0;
  return NextResponse.json(validatePromo(body.code ?? "", subtotal));
}
