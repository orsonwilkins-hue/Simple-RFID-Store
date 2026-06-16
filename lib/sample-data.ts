/**
 * Phase-1 sample/test data.
 *
 * This stands in for the real catalog (which will come from Stripe products) and
 * the real account data (which will come from Postgres + Stripe/SimpleRFID). It
 * lets the prototype be fully clickable with realistic content and NO live
 * integrations. Prices are integer cents.
 */

export type ProductCategory = "labels" | "ribbons" | "hardware" | "accessories";

/** Which dashboard fulfillment bucket a product maps to (Base44 locations[]). */
export type FulfillmentKind = "reader" | "printer" | "label" | "ribbon";

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  blurb: string;
  description: string;
  priceCents: number;
  unit: string;
  image: string; // emoji stand-in for prototype imagery
  subscribable: boolean;
  popular?: boolean;
  compatibleWith?: string[]; // e.g. printer models — used later for filtering
  // --- Populated when the catalog is sourced from Stripe (optional so the sample
  //     data and all existing UI keep working unchanged). ---
  sku?: string;
  imageUrl?: string; // real product image from Stripe metadata
  stripeProductId?: string;
  stripePriceId?: string;
  fulfillmentKind?: FulfillmentKind;
}

export const PRODUCTS: Product[] = [
  {
    id: "lbl-2x1-rfid",
    name: '2" x 1" RFID Labels',
    category: "labels",
    blurb: "General-purpose UHF RFID labels — 2,000 per roll.",
    description:
      "Our most popular general-purpose UHF RFID inlay label. Reliable read range, strong adhesive, and consistent print quality. Sold per roll of 2,000.",
    priceCents: 8900,
    unit: "roll (2,000)",
    image: "🏷️",
    subscribable: true,
    popular: true,
    compatibleWith: ["Zebra ZD621R", "Zebra ZT411R"],
  },
  {
    id: "lbl-4x2-rfid",
    name: '4" x 2" RFID Labels',
    category: "labels",
    blurb: "Larger-format UHF RFID labels — 1,500 per roll.",
    description:
      "Larger 4x2 format for cartons and shipping. UHF RFID inlay with high read reliability. Sold per roll of 1,500.",
    priceCents: 11900,
    unit: "roll (1,500)",
    image: "🏷️",
    subscribable: true,
    popular: true,
    compatibleWith: ["Zebra ZT411R"],
  },
  {
    id: "rbn-wax-resin",
    name: "Wax-Resin Ribbon",
    category: "ribbons",
    blurb: "Premium wax-resin thermal transfer ribbon.",
    description:
      "High-durability wax-resin ribbon for crisp, smudge-resistant prints on RFID labels. One ribbon covers roughly four label rolls.",
    priceCents: 3400,
    unit: "ribbon",
    image: "🎞️",
    subscribable: true,
    popular: true,
    compatibleWith: ["Zebra ZD621R", "Zebra ZT411R"],
  },
  {
    id: "rbn-resin",
    name: "Full Resin Ribbon",
    category: "ribbons",
    blurb: "Maximum-durability resin ribbon for harsh environments.",
    description:
      "Full resin ribbon for the most demanding applications — chemical and scratch resistant.",
    priceCents: 4200,
    unit: "ribbon",
    image: "🎞️",
    subscribable: true,
  },
  {
    id: "hw-zd621r",
    name: "Zebra ZD621R Desktop Printer",
    category: "hardware",
    blurb: "Compact desktop RFID label printer.",
    description:
      "Desktop UHF RFID printer-encoder. Ideal for storefronts and smaller back rooms. Includes USB + Ethernet.",
    priceCents: 169900,
    unit: "each",
    image: "🖨️",
    subscribable: false,
    compatibleWith: ["2\" x 1\" RFID Labels", "Wax-Resin Ribbon"],
  },
  {
    id: "hw-handheld",
    name: "Handheld RFID Reader",
    category: "hardware",
    blurb: "Bluetooth UHF handheld reader/scanner.",
    description:
      "Rugged Bluetooth handheld for cycle counts and receiving. Pairs with the SimpleRFID app.",
    priceCents: 124900,
    unit: "each",
    image: "📟",
    subscribable: false,
  },
  {
    id: "acc-printhead",
    name: "Replacement Printhead",
    category: "accessories",
    blurb: "OEM printhead for ZD621R.",
    description: "Genuine replacement printhead to keep print quality sharp.",
    priceCents: 21900,
    unit: "each",
    image: "🔧",
    subscribable: false,
  },
];

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  labels: "Labels",
  ribbons: "Ribbons",
  hardware: "Hardware",
  accessories: "Accessories",
};

/* ── Sample account data (stands in for Postgres + Stripe/SimpleRFID) ──────── */

export interface PastOrderLine {
  productId: string;
  qty: number;
}
export interface PastOrder {
  id: string;
  date: string;
  status: "Fulfilled" | "Processing" | "Pending acceptance";
  lines: PastOrderLine[];
  totalCents: number;
  tracking?: string;
}

export const SAMPLE_USER = {
  name: "Jordan Lee",
  company: "Northgate Hardware Co.",
  email: "jordan@northgate-hardware.example",
  role: "Admin",
  location: "Northgate — Store #1",
};

export const PAST_ORDERS: PastOrder[] = [
  {
    id: "SR-10428",
    date: "2026-05-22",
    status: "Fulfilled",
    lines: [
      { productId: "lbl-2x1-rfid", qty: 6 },
      { productId: "rbn-wax-resin", qty: 2 },
    ],
    totalCents: 6 * 8900 + 2 * 3400,
    tracking: "1Z999AA10123456784",
  },
  {
    id: "SR-10390",
    date: "2026-04-18",
    status: "Fulfilled",
    lines: [{ productId: "lbl-4x2-rfid", qty: 4 }],
    totalCents: 4 * 11900,
    tracking: "1Z999AA10123456785",
  },
  {
    id: "SR-10350",
    date: "2026-03-30",
    status: "Fulfilled",
    lines: [
      { productId: "lbl-2x1-rfid", qty: 10 },
      { productId: "rbn-wax-resin", qty: 3 },
    ],
    totalCents: 10 * 8900 + 3 * 3400,
    tracking: "1Z999AA10123456786",
  },
];

export interface Subscription {
  id: string;
  productId: string;
  qty: number;
  interval: "monthly" | "quarterly";
  nextBilling: string;
  type: "consumable" | "saas";
  autoRenew: boolean;
}

export const SAMPLE_SUBSCRIPTIONS: Subscription[] = [
  {
    id: "sub-cons-1",
    productId: "lbl-2x1-rfid",
    qty: 6,
    interval: "monthly",
    nextBilling: "2026-07-01",
    type: "consumable",
    autoRenew: true,
  },
  {
    id: "sub-cons-2",
    productId: "rbn-wax-resin",
    qty: 2,
    interval: "monthly",
    nextBilling: "2026-07-01",
    type: "consumable",
    autoRenew: true,
  },
  {
    id: "sub-saas-1",
    productId: "saas-store-1",
    qty: 1,
    interval: "monthly",
    nextBilling: "2026-07-01",
    type: "saas",
    autoRenew: true,
  },
];

export const SAAS_PLAN = {
  id: "saas-store-1",
  name: "SimpleRFID — Store #1 Software",
  priceCents: 19900,
  interval: "monthly" as const,
};

/* ── Smart reorder: sample media-consumption data ──────────────────────────
 * Stands in for real print/consumption telemetry from SimpleRFID. Drives the
 * "running low" suggestions and consumption bars in the portal. */
export interface Consumption {
  productId: string;
  percentRemaining: number; // 0–100
  daysLeft: number;
}

export const SAMPLE_CONSUMPTION: Consumption[] = [
  { productId: "lbl-2x1-rfid", percentRemaining: 14, daysLeft: 6 },
  { productId: "rbn-wax-resin", percentRemaining: 22, daysLeft: 9 },
  { productId: "lbl-4x2-rfid", percentRemaining: 68, daysLeft: 31 },
];

/** Consumables that are low enough to suggest reordering (most urgent first). */
export function lowConsumables(threshold = 30): Consumption[] {
  return SAMPLE_CONSUMPTION.filter((c) => c.percentRemaining <= threshold).sort(
    (a, b) => a.percentRemaining - b.percentRemaining,
  );
}

/* ── Bundles: hardware + consumables packaged with an incentive ───────────── */
export interface Bundle {
  id: string;
  name: string;
  description: string;
  image: string;
  lines: { productId: string; qty: number }[];
  priceCents: number; // discounted bundle price
}

export const BUNDLES: Bundle[] = [
  {
    id: "bundle-starter",
    name: "Storefront Starter Kit",
    description: "Everything to start tagging: desktop printer, labels & ribbon.",
    image: "📦",
    lines: [
      { productId: "hw-zd621r", qty: 1 },
      { productId: "lbl-2x1-rfid", qty: 2 },
      { productId: "rbn-wax-resin", qty: 2 },
    ],
    priceCents: 184900,
  },
  {
    id: "bundle-media",
    name: "Label + Ribbon Refill Pack",
    description: "Stock up: 4 label rolls + 2 ribbons at a bundle price.",
    image: "🎁",
    lines: [
      { productId: "lbl-2x1-rfid", qty: 4 },
      { productId: "rbn-wax-resin", qty: 2 },
    ],
    priceCents: 39900,
  },
];

/** Full (un-bundled) price of a bundle's contents. */
export function bundleListPriceCents(bundle: Bundle): number {
  return bundle.lines.reduce((sum, l) => {
    const product = getProduct(l.productId);
    return sum + (product ? product.priceCents * l.qty : 0);
  }, 0);
}

/* ── Cross-sell: simple "frequently bought together" recommendations ──────── */
const RECOMMENDATIONS: Record<string, string[]> = {
  "lbl-2x1-rfid": ["rbn-wax-resin", "acc-printhead"],
  "lbl-4x2-rfid": ["rbn-resin", "rbn-wax-resin"],
  "rbn-wax-resin": ["lbl-2x1-rfid"],
  "hw-zd621r": ["lbl-2x1-rfid", "rbn-wax-resin", "acc-printhead"],
  "hw-handheld": ["lbl-2x1-rfid"],
};

/** Recommend products related to the given cart item ids (excluding cart items). */
export function recommendForCart(cartIds: string[], limit = 3): Product[] {
  const inCart = new Set(cartIds);
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const id of cartIds) {
    for (const recId of RECOMMENDATIONS[id] ?? []) {
      if (inCart.has(recId) || seen.has(recId)) continue;
      const product = getProduct(recId);
      if (product) {
        out.push(product);
        seen.add(recId);
      }
      if (out.length >= limit) return out;
    }
  }
  return out;
}
