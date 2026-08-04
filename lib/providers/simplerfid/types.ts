/**
 * SimpleRFID read-provider interface (portability layer).
 *
 * The store reads a customer's real SimpleRFID data — their locations, equipment
 * (printers), on-hand inventory, and printing history — through this interface so
 * feature code never touches the vendor API directly. Same pattern as our other
 * providers: a real implementation when a token is configured, a mock otherwise.
 *
 * IMPORTANT — two different "catalogs" (do not merge):
 *   - The store's SELLABLE catalog (labels/ribbons/hardware customers buy) = Stripe.
 *   - SimpleRFID `products`/`inventory` = the customer's OWN goods they tag & print
 *     labels for (often Shopify-synced). That is what these types describe.
 *
 * Everything here is READ-ONLY. Provisioning writes (create-location, etc.) are not
 * exposed by the External API v3 — see knowledge/simplerfid-api-notes.md.
 */

/** A customer location (store / distribution center). */
export interface SimpleRfidLocation {
  id: number;
  name: string;
  /** "store", "dc", … */
  type: string;
  vendorId: number;
  /** e.g. "store:92219" — the key used to scope inventory/printing queries. */
  locationKey: string;
}

/** A printer / station belonging to the customer. */
export interface SimpleRfidPrinter {
  name: string;
  displayName: string;
  serialNumber: string;
  /** "Online" | "Offline" | … (as reported by the platform). */
  status: string;
  /** Printhead resolution, e.g. "D203", "D300", "D600". */
  dpi: string;
  firmware: string;
  /** "Lan" | "Usb" | … */
  connectedBy: string;
  /** Populated when the printer needs attention (e.g. "The paper is out."). */
  issueDescription: string | null;
  /** ISO timestamp of last disconnect, if offline. */
  disconnected: string | null;
}

/** One on-hand / scanned inventory product at a location. */
export interface SimpleRfidInventoryItem {
  key: string;
  productId: number;
  name: string;
  sku: string;
  category: string | null;
  /** Number of RFID tags seen (i.e. on-hand units). */
  tagCount: number;
  productItemsCount: number;
  locationIds: string[];
}

/** One printing event — the raw signal for "running low on labels" reorder logic. */
export interface SimpleRfidPrintJob {
  /** Labels/tags produced by this job (best-effort across shapes). */
  tagsPrinted: number;
  /** ISO timestamp of the job, when available. */
  printedAt: string | null;
  serialNumber: string;
  /** Anything else the API returns, preserved for later refinement. */
  raw: Record<string, unknown>;
}

export interface SimpleRfidProvider {
  readonly name: string;
  /** True when a real token is configured (vs. the mock). */
  readonly live: boolean;
  getLocations(): Promise<SimpleRfidLocation[]>;
  getPrinters(): Promise<SimpleRfidPrinter[]>;
  getInventory(opts?: { locationKey?: string; take?: number }): Promise<SimpleRfidInventoryItem[]>;
  getPrintJobs(serialNumber: string, opts?: { take?: number }): Promise<SimpleRfidPrintJob[]>;
}
