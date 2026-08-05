import "server-only";
import { serverConfig } from "../../config";
import type {
  CartLine,
  ShippingDestination,
  ShippingProvider,
  ShippingRate,
} from "../types";

/**
 * Live shipping rates via Shippo.
 *
 * Creates a Shippo Shipment (from-origin + destination + estimated parcel) and
 * returns the carrier rates it quotes. Ship-FROM comes from config (seeded to the
 * Simple RFID default sender; Shippo's API doesn't expose which saved address is
 * the default). Parcel weight is estimated from cart quantity until products carry
 * real shipping weights.
 *
 * Fails SOFT: any error returns [] so checkout degrades to "no live rates" rather
 * than crashing. The Shippo rate `object_id` is preserved on each rate so a later
 * phase can buy the label + get tracking without re-rating.
 */
export class ShippoShippingProvider implements ShippingProvider {
  readonly name = "shippo";
  private readonly base = "https://api.goshippo.com";

  constructor(private token: string) {}

  private get authHeaders(): Record<string, string> {
    return {
      Authorization: `ShippoToken ${this.token}`,
      "Content-Type": "application/json",
    };
  }

  private estimateParcel(lines: CartLine[]) {
    const p = serverConfig.shipping.parcel;
    const units = lines.reduce((sum, l) => sum + l.qty, 0);
    const weightOz = Math.max(1, p.baseOunces + p.perItemOunces * units);
    return {
      length: String(p.lengthIn),
      width: String(p.widthIn),
      height: String(p.heightIn),
      distance_unit: "in",
      weight: String(weightOz),
      mass_unit: "oz",
    };
  }

  async getRates(input: {
    to: ShippingDestination;
    lines: CartLine[];
  }): Promise<ShippingRate[]> {
    const from = serverConfig.shipping.from;
    const to = input.to;

    const payload = {
      address_from: {
        name: from.name,
        company: from.company,
        street1: from.street1,
        city: from.city,
        state: from.state,
        zip: from.zip,
        country: from.country,
        phone: from.phone,
      },
      address_to: {
        name: to.name || "Customer",
        street1: to.street1 || "",
        street2: to.street2 || "",
        city: to.city || "",
        state: to.state || "",
        zip: to.postalCode,
        country: to.country || "US",
      },
      parcels: [this.estimateParcel(input.lines)],
      async: false,
    };

    try {
      const res = await fetch(`${this.base}/shipments/`, {
        method: "POST",
        headers: this.authHeaders,
        body: JSON.stringify(payload),
        cache: "no-store",
      });
      if (!res.ok) {
        console.error(`[shippo] shipment create → ${res.status}: ${(await res.text()).slice(0, 300)}`);
        return [];
      }
      const data = (await res.json()) as { rates?: ShippoRate[] };
      const rates = Array.isArray(data.rates) ? data.rates : [];
      return rates
        .filter((r) => (r.currency ?? "USD") === "USD")
        .map((r) => ({
          carrier: r.provider,
          service: r.servicelevel?.name ?? r.servicelevel?.token ?? "Shipping",
          amountCents: Math.round(parseFloat(r.amount) * 100),
          estDays: r.estimated_days ?? undefined,
          rateId: r.object_id,
        }))
        .filter((r) => Number.isFinite(r.amountCents) && r.amountCents > 0)
        .sort((a, b) => a.amountCents - b.amountCents);
    } catch (err) {
      console.error("[shippo] getRates failed:", err);
      return [];
    }
  }
}

/** Minimal shape of a Shippo rate object (only the fields we use). */
interface ShippoRate {
  object_id: string;
  amount: string;
  currency?: string;
  provider: string;
  estimated_days?: number | null;
  servicelevel?: { name?: string; token?: string };
}
