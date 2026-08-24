/**
 * Subscription billing cadences. Because we build the recurring price inline at
 * checkout (no pre-created Stripe prices), any cadence here just works — add a row
 * to offer a new one. Shared by the product UI and the server (which validates the
 * chosen key, so clients can't inject arbitrary intervals).
 */
export interface Cadence {
  key: string;
  label: string;
  interval: "day" | "week" | "month" | "year";
  intervalCount: number;
}

export const CADENCES: Cadence[] = [
  { key: "weekly", label: "Weekly", interval: "week", intervalCount: 1 },
  { key: "monthly", label: "Monthly", interval: "month", intervalCount: 1 },
  { key: "bimonthly", label: "Every 2 months", interval: "month", intervalCount: 2 },
  { key: "quarterly", label: "Quarterly (every 3 months)", interval: "month", intervalCount: 3 },
  { key: "semiannual", label: "Every 6 months", interval: "month", intervalCount: 6 },
  { key: "yearly", label: "Yearly", interval: "year", intervalCount: 1 },
];

/** Look up a cadence by key; defaults to monthly. */
export function cadenceByKey(key?: string): Cadence {
  return CADENCES.find((c) => c.key === key) ?? CADENCES[1];
}
