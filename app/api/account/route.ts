import { NextResponse } from "next/server";
import { getSimpleRfidProvider } from "@/lib/providers";

/**
 * Real account data for the Account page: the customer's SimpleRFID locations and
 * equipment. Runs server-side so the SIMPLERFID_API_KEY never reaches the browser.
 *
 * `connected` is false when we're on the mock provider (no token) — the UI badges
 * the data as sample rather than pretending it's live.
 */
export async function GET() {
  const provider = getSimpleRfidProvider();
  const [locations, printers] = await Promise.all([
    provider.getLocations(),
    provider.getPrinters(),
  ]);

  return NextResponse.json({
    connected: provider.live,
    vendorId: locations[0]?.vendorId ?? null,
    locations,
    printers,
  });
}
