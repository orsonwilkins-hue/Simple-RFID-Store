import type {
  ShippingDestination,
  CartLine,
  ShippingProvider,
  ShippingRate,
} from "../types";

/**
 * Mock shipping provider — returns plausible rate options so the checkout flow
 * works with no Shippo credentials. Swapped for a real ShippoShippingProvider
 * (same interface) in Phase 2. Rates scale loosely with cart quantity so the
 * numbers feel real.
 */
export class MockShippingProvider implements ShippingProvider {
  readonly name = "mock";

  async getRates(input: { to: ShippingDestination; lines: CartLine[] }): Promise<
    ShippingRate[]
  > {
    const units = input.lines.reduce((sum, l) => sum + l.qty, 0);
    const base = 900 + units * 60; // cents
    return [
      { carrier: "USPS", service: "Ground Advantage", amountCents: base, estDays: 5 },
      { carrier: "UPS", service: "Ground", amountCents: base + 450, estDays: 3 },
      { carrier: "UPS", service: "2nd Day Air", amountCents: base + 2200, estDays: 2 },
      { carrier: "FedEx", service: "Standard Overnight", amountCents: base + 4800, estDays: 1 },
    ];
  }
}
