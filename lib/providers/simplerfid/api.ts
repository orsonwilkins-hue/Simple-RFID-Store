import "server-only";
import type {
  SimpleRfidInventoryItem,
  SimpleRfidLocation,
  SimpleRfidPrintJob,
  SimpleRfidPrinter,
  SimpleRfidProvider,
} from "./types";

/**
 * Real SimpleRFID External API v3 client.
 *
 * Auth is the `X-Api-Key` header (the portal token). The token is account-scoped
 * (one vendor) — perfect for the internal build; a service-level key + CustomerId
 * scoping is the multi-customer path for later. See knowledge/simplerfid-api-notes.md.
 *
 * All methods fail SOFT: on a network error or non-2xx they log and return an empty
 * array. The Account page treats "no data" the same as "not connected yet" rather
 * than throwing — a flaky platform call must never take down the whole account view.
 */
export class SimpleRfidApiProvider implements SimpleRfidProvider {
  readonly name = "simplerfid";
  readonly live = true;

  constructor(
    private apiKey: string,
    private baseUrl: string,
  ) {}

  private async get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T | null> {
    const url = new URL(`${this.baseUrl}${path}`);
    for (const [k, v] of Object.entries(params ?? {})) {
      if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
    }
    try {
      const res = await fetch(url.toString(), {
        headers: { "X-Api-Key": this.apiKey, Accept: "application/json" },
        // Platform data changes constantly; never serve a stale cached copy.
        cache: "no-store",
      });
      if (!res.ok) {
        console.error(`[simplerfid] GET ${path} → ${res.status}`);
        return null;
      }
      return (await res.json()) as T;
    } catch (err) {
      console.error(`[simplerfid] GET ${path} failed:`, err);
      return null;
    }
  }

  async getLocations(): Promise<SimpleRfidLocation[]> {
    const data = await this.get<SimpleRfidLocation[]>("/v3/locations");
    return Array.isArray(data) ? data : [];
  }

  async getPrinters(): Promise<SimpleRfidPrinter[]> {
    const data = await this.get<SimpleRfidPrinter[]>("/v3/stations/printers");
    return Array.isArray(data) ? data : [];
  }

  async getInventory(opts?: { locationKey?: string; take?: number }): Promise<SimpleRfidInventoryItem[]> {
    const data = await this.get<SimpleRfidInventoryItem[]>("/v3/inventory", {
      LocationKey: opts?.locationKey,
      Take: opts?.take ?? 50,
    });
    return Array.isArray(data) ? data : [];
  }

  async getPrintJobs(serialNumber: string, opts?: { take?: number }): Promise<SimpleRfidPrintJob[]> {
    const data = await this.get<Record<string, unknown>[]>(
      `/v3/printers/${encodeURIComponent(serialNumber)}/jobs`,
      { Take: opts?.take ?? 50 },
    );
    if (!Array.isArray(data)) return [];
    // The GET jobs response shape isn't pinned in the spec (test account returns
    // none), so normalise defensively across the field names it might use.
    return data.map((row) => ({
      serialNumber,
      tagsPrinted: Number(
        row.newTagsCount ?? row.tagsPrinted ?? row.tagCount ?? row.quantity ?? 0,
      ),
      printedAt: (row.printedAt ?? row.createdAt ?? row.date ?? null) as string | null,
      raw: row,
    }));
  }
}
