import "server-only";
import type {
  FulfillmentOrder,
  FulfillmentProvider,
  FulfillmentResult,
} from "./types";

/**
 * Pushes orders into the quote tool's fulfillment dashboard via the Base44 REST
 * Entity API. Orders are stored as `Configuration` records (the quote tool uses
 * that entity for both quotes and orders).
 *
 * Per Base44: a record enters the "New Orders" queue when
 *   status = "processing" AND fulfillment_status = "pending".
 *
 * Line items live inside `locations[].{readers,printers,labels,ribbons}` (NOT the
 * top-level `hardware_items_breakdown`). Each item carries its Stripe product/price
 * ids, which the dashboard uses for financial calc — so those ids must come from the
 * Stripe-sourced catalog. See knowledge/base44-fulfillment-integration.md.
 *
 * ⚠️ Two custom fields must exist on the Configuration entity in Base44:
 *   - `source`              (tags where the order came from)
 *   - `storefront_order_id` (our id, for idempotency)
 */
export class Base44FulfillmentProvider implements FulfillmentProvider {
  readonly name = "base44";

  constructor(
    private apiKey: string,
    private appId: string,
    private baseUrl: string,
    private source: string,
  ) {}

  private get entityUrl(): string {
    return `${this.baseUrl}/apps/${this.appId}/entities/Configuration`;
  }

  private get headers(): Record<string, string> {
    // Base44 REST API authenticates with an `api_key` header (matches the SDK).
    return {
      api_key: this.apiKey,
      "Content-Type": "application/json",
    };
  }

  private toLineItem(line: FulfillmentOrder["lines"][number]) {
    return {
      name: line.name,
      sku: line.sku ?? "",
      quantity: line.qty,
      unit_price: line.unitAmountCents / 100,
      stripe_product_id: line.stripeProductId ?? "",
      stripe_price_id: line.stripePriceId ?? "",
      model: line.model ?? "",
    };
  }

  /** Split lines into the dashboard's typed buckets within a single location. */
  private toLocation(order: FulfillmentOrder) {
    const bucket = (kind: string) =>
      order.lines.filter((l) => l.kind === kind).map((l) => this.toLineItem(l));
    return {
      name: "Storefront order",
      readers: bucket("reader"),
      printers: bucket("printer"),
      labels: bucket("label"),
      ribbons: bucket("ribbon"),
    };
  }

  async pushOrder(order: FulfillmentOrder): Promise<FulfillmentResult> {
    // Idempotency: best-effort check for an existing record with this id so a
    // retry doesn't create a duplicate in the live queue. If the filter syntax
    // isn't supported we fail open (proceed to create) rather than block orders.
    try {
      const existing = await this.findByStorefrontId(order.storefrontOrderId);
      if (existing) {
        return { ok: true, externalId: existing, duplicate: true };
      }
    } catch {
      /* fail open — still attempt the create below */
    }

    const payload = {
      company_name: order.company,
      contact_name: order.contactName,
      contact_email: order.contactEmail,
      status: "processing",
      fulfillment_status: "pending",
      total_one_time: order.totalCents / 100,
      hardware_total: order.subtotalCents / 100,
      locations: [this.toLocation(order)],
      shipping_address: order.shipping.address,
      shipping_city: order.shipping.city,
      shipping_state: order.shipping.state,
      shipping_postal_code: order.shipping.postalCode,
      shipping_country: order.shipping.country ?? "US",
      source: this.source,
      storefront_order_id: order.storefrontOrderId,
    };

    const res = await fetch(this.entityUrl, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      return {
        ok: false,
        error: `Base44 create failed (${res.status}): ${detail.slice(0, 300)}`,
      };
    }

    const created = (await res.json().catch(() => ({}))) as { id?: string };
    return { ok: true, externalId: created.id };
  }

  /** Returns the Base44 record id if one already exists for this storefront id. */
  private async findByStorefrontId(storefrontOrderId: string): Promise<string | null> {
    const url = `${this.entityUrl}?storefront_order_id=${encodeURIComponent(storefrontOrderId)}`;
    const res = await fetch(url, { headers: this.headers });
    if (!res.ok) throw new Error(`lookup failed ${res.status}`);
    const data = (await res.json()) as unknown;
    const records = Array.isArray(data)
      ? data
      : ((data as { items?: unknown[]; results?: unknown[] })?.items ??
        (data as { results?: unknown[] })?.results ??
        []);
    const first = (records as Array<{ id?: string }>)[0];
    return first?.id ?? null;
  }
}
