import { NextResponse } from "next/server";
import { serverConfig } from "@/lib/config";

export const runtime = "nodejs";

/** Where the identity server returns after logout — just go home. */
export async function GET() {
  return NextResponse.redirect(new URL("/", serverConfig.app.baseUrl));
}
