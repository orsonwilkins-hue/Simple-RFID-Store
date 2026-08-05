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

  /**
   * Map a line to the dashboard's item shape. Hardware (readers/printers) key their
   * display off `model` + `name` + `image`; consumables (labels/ribbons) key off
   * `type`. All buckets require quantity + unit_price (dollars) + Stripe ids, which
   * the dashboard uses for financial calc. Matches a real quote-tool order item.
   */
  private toLineItem(line: FulfillmentOrder["lines"][number]) {
    const base = {
      quantity: line.qty,
      unit_price: line.unitAmountCents / 100,
      stripe_product_id: line.stripeProductId ?? "",
      stripe_price_id: line.stripePriceId ?? "",
      name: line.name,
      sku: line.sku ?? "",
      // Real product photo on every line so the dashboard can show it (not just an icon).
      image: line.imageUrl ?? "",
    };
    if (line.kind === "reader" || line.kind === "printer") {
      return { ...base, model: line.model || line.stripeProductId || "" };
    }
    // label / ribbon
    return { ...base, type: line.name };
  }

  /**
   * A single location holding the typed line buckets AND the ship-to address.
   * Real paid orders carry the destination on the location (shipping_option
   * "to_location"), which is what the fulfillment view reads — so store orders
   * slot in identically.
   */
  private toLocation(order: FulfillmentOrder) {
    const bucket = (kind: string) =>
      order.lines.filter((l) => l.kind === kind).map((l) => this.toLineItem(l));
    const s = order.shipping;
    return {
      name: "Storefront order",
      type: "store",
      address: s.address,
      address_line_2: "",
      city: s.city,
      state: s.state,
      postal_code: s.postalCode,
      country: s.country ?? "US",
      contact_email: order.contactEmail,
      contact_phone: order.contactPhone ?? "",
      shipping_option: "to_location",
      selected_shipping_rate: order.selectedRate
        ? {
            object_id: order.selectedRate.rateId ?? "",
            provider: order.selectedRate.carrier ?? "",
            servicelevel: { name: order.selectedRate.service ?? "" },
            amount: String((order.selectedRate.amountCents ?? order.shippingCents) / 100),
          }
        : null,
      readers: bucket("reader"),
      printers: bucket("printer"),
      labels: bucket("label"),
      ribbons: bucket("ribbon"),
    };
  }

  private sumKindCents(order: FulfillmentOrder, kinds: string[]): number {
    return order.lines
      .filter((l) => kinds.includes(l.kind))
      .reduce((sum, l) => sum + l.unitAmountCents * l.qty, 0);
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

    const toDollars = (cents: number) => Math.round(cents) / 100;
    const hardwareCents = this.sumKindCents(order, ["reader", "printer"]);
    const consumablesCents = this.sumKindCents(order, ["label", "ribbon"]);

    const payload = {
      company_name: order.company,
      contact_name: order.contactName,
      contact_email: order.contactEmail,
      contact_phone: order.contactPhone ?? "",
      // "New Orders" queue = status ≠ draft AND fulfillment_status = pending.
      status: "processing",
      fulfillment_status: "pending",
      payment_option: "full",
      number_of_locations: 1,

      // Financials — mirror a real paid quote-tool order so the dashboard's totals
      // (it reads `final_total_paid` + the `final_*` breakdown) match what was paid.
      total_one_time: toDollars(hardwareCents + consumablesCents),
      hardware_total: toDollars(hardwareCents),
      shipping_cost: toDollars(order.shippingCents),
      final_hardware_total: toDollars(hardwareCents),
      final_labels_total: toDollars(consumablesCents),
      final_processing_fee: 0,
      final_setup_fee: 0,
      final_software_first_period: 0,
      final_shipping_cost: toDollars(order.shippingCents),
      final_total_paid: toDollars(order.totalCents),

      locations: [this.toLocation(order)],

      // Top-level shipping (kept alongside the location-level address).
      shipping_address: order.shipping.address,
      shipping_city: order.shipping.city,
      shipping_state: order.shipping.state,
      shipping_postal_code: order.shipping.postalCode,
      shipping_country: order.shipping.country ?? "US",

      // Payment + Stripe linkage (parity with quote orders).
      payment_method_type: order.payment?.methodType ?? "card",
      payment_completed_at: order.payment?.completedAt ?? null,
      stripe_customer_id: order.payment?.stripeCustomerId ?? null,
      stripe_payment_intent_id: order.payment?.stripePaymentIntentId ?? null,
      stripe_checkout_session_id: order.payment?.stripeCheckoutSessionId ?? null,

      // Official invoice — for our records in the admin view (and the customer's).
      invoice_url: order.invoiceUrl ?? null,
      invoice_pdf: order.invoicePdfUrl ?? null,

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
