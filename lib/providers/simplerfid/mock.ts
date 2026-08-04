import type {
  SimpleRfidInventoryItem,
  SimpleRfidLocation,
  SimpleRfidPrintJob,
  SimpleRfidPrinter,
  SimpleRfidProvider,
} from "./types";

/**
 * Mock SimpleRFID provider — used when no SIMPLERFID_API_KEY is configured, so the
 * store runs with zero setup. Values mirror the real API's shapes (verified live)
 * but are clearly labelled as sample data so the UI can badge them as "not connected".
 */
export class MockSimpleRfidProvider implements SimpleRfidProvider {
  readonly name = "simplerfid-mock";
  readonly live = false;

  async getLocations(): Promise<SimpleRfidLocation[]> {
    return [
      { id: 1, name: "Sample Store", type: "store", vendorId: 0, locationKey: "store:1" },
      { id: 2, name: "Sample Warehouse", type: "dc", vendorId: 0, locationKey: "dc:2" },
    ];
  }

  async getPrinters(): Promise<SimpleRfidPrinter[]> {
    return [
      {
        name: "Sample Printer",
        displayName: "Sample Printer",
        serialNumber: "SAMPLE-0001",
        status: "Offline",
        dpi: "D203",
        firmware: "—",
        connectedBy: "Lan",
        issueDescription: null,
        disconnected: null,
      },
    ];
  }

  async getInventory(): Promise<SimpleRfidInventoryItem[]> {
    return [];
  }

  async getPrintJobs(): Promise<SimpleRfidPrintJob[]> {
    return [];
  }
}
