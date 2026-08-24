/**
 * Demo derivations from the LIVE catalog.
 *
 * The home/account "smart" sections (running low, your usual orders, bundles,
 * cross-sell) need real product references. Until we have real order history and
 * print telemetry (Postgres + SimpleRFID), we DERIVE plausible demo content from
 * the live Stripe catalog so everything points at real products instead of the old
 * hardcoded sample ids. Swap these for real data sources later.
 */
import type { Product } from "./sample-data";

/**
 * Master switch for FABRICATED demo content (fake usage %, fake past orders, fake
 * bundle savings). OFF so the store never presents invented data as real. Flip to
 * true only for a design demo. These become real once we have order history +
 * SimpleRFID print telemetry (Postgres milestone). Note: cross-sell recommendations
 * (recommendForCart) are NOT gated — they use real catalog products, not fake data.
 */
const SAMPLE_DATA_ENABLED = false;

const consumables = (products: Product[]) =>
  products.filter((p) => p.category === "labels" || p.category === "ribbons");

export interface RunningLowItem {
  product: Product;
  percentRemaining: number;
  daysLeft: number;
}

/** A couple of consumables shown as "running low" (synthetic usage figures). */
export function deriveRunningLow(products: Product[]): RunningLowItem[] {
  if (!SAMPLE_DATA_ENABLED) return []; // no fake "running low" until real usage data
  const picks = consumables(products).slice(0, 2);
  const figures = [
    { percentRemaining: 14, daysLeft: 6 },
    { percentRemaining: 22, daysLeft: 9 },
  ];
  return picks.map((product, i) => ({ product, ...figures[i] }));
}

export interface UsualOrder {
  id: string;
  date: string;
  status: "Fulfilled";
  lines: { productId: string; qty: number }[];
  totalCents: number;
  tracking: string;
}

/** "Your usual orders" — derived from real consumables for one-click reorder. */
export function deriveUsualOrders(products: Product[]): UsualOrder[] {
  if (!SAMPLE_DATA_ENABLED) return []; // no fake order history until it's persisted
  const cons = consumables(products);
  if (cons.length === 0) return [];
  const a = cons[0];
  const b = cons[1] ?? cons[0];
  return [
    {
      id: "SR-10428",
      date: "2026-05-22",
      status: "Fulfilled",
      lines: [
        { productId: a.id, qty: 6 },
        { productId: b.id, qty: 2 },
      ],
      totalCents: a.priceCents * 6 + b.priceCents * 2,
      tracking: "1Z999AA10123456784",
    },
    {
      id: "SR-10390",
      date: "2026-04-18",
      status: "Fulfilled",
      lines: [{ productId: a.id, qty: 4 }],
      totalCents: a.priceCents * 4,
      tracking: "1Z999AA10123456785",
    },
  ];
}

export interface DemoBundle {
  id: string;
  name: string;
  description: string;
  image: string;
  lines: { productId: string; qty: number }[];
  priceCents: number; // discounted (~10% off contents)
}

/** Build bundles from real products: a hardware starter kit + a media refill. */
export function deriveBundles(products: Product[]): DemoBundle[] {
  if (!SAMPLE_DATA_ENABLED) return []; // no invented bundle savings until real pricing
  const cons = consumables(products);
  const labels = products.filter((p) => p.category === "labels");
  const ribbons = products.filter((p) => p.category === "ribbons");
  const printer = products.find((p) => p.fulfillmentKind === "printer");

  const out: DemoBundle[] = [];
  const discount = (lines: { productId: string; qty: number }[]) => {
    const list = lines.reduce((s, l) => {
      const p = products.find((x) => x.id === l.productId);
      return s + (p ? p.priceCents * l.qty : 0);
    }, 0);
    return Math.round(list * 0.9); // ~10% off
  };

  if (printer && labels[0] && ribbons[0]) {
    const lines = [
      { productId: printer.id, qty: 1 },
      { productId: labels[0].id, qty: 2 },
      { productId: ribbons[0].id, qty: 2 },
    ];
    out.push({
      id: "bundle-starter",
      name: "Storefront Starter Kit",
      description: "Everything to start tagging: printer, labels & ribbon.",
      image: "📦",
      lines,
      priceCents: discount(lines),
    });
  }
  if (labels[0] && ribbons[0]) {
    const lines = [
      { productId: labels[0].id, qty: 4 },
      { productId: ribbons[0].id, qty: 2 },
    ];
    out.push({
      id: "bundle-media",
      name: "Label + Ribbon Refill Pack",
      description: "Stock up: label rolls + ribbons at a bundle price.",
      image: "🎁",
      lines,
      priceCents: discount(lines),
    });
  } else if (cons.length >= 2) {
    const lines = cons.slice(0, 2).map((p) => ({ productId: p.id, qty: 2 }));
    out.push({
      id: "bundle-media",
      name: "Consumables Refill Pack",
      description: "Stock up on your usual consumables at a bundle price.",
      image: "🎁",
      lines,
      priceCents: discount(lines),
    });
  }
  return out;
}

/** Cross-sell: recommend in-category-complementary products not already in cart. */
export function recommendForCart(
  products: Product[],
  cartIds: string[],
  limit = 3,
): Product[] {
  if (cartIds.length === 0) return [];
  const inCart = new Set(cartIds);
  const cartProducts = cartIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));
  const hasLabels = cartProducts.some((p) => p.category === "labels");
  const hasRibbons = cartProducts.some((p) => p.category === "ribbons");

  // If buying labels, suggest ribbons (and vice-versa); else suggest popular consumables.
  const wanted: Product[] = [];
  if (hasLabels) wanted.push(...products.filter((p) => p.category === "ribbons"));
  if (hasRibbons) wanted.push(...products.filter((p) => p.category === "labels"));
  if (wanted.length === 0)
    wanted.push(
      ...products.filter((p) => p.category === "labels" || p.category === "ribbons"),
    );

  const seen = new Set<string>();
  const out: Product[] = [];
  for (const p of wanted) {
    if (inCart.has(p.id) || seen.has(p.id)) continue;
    seen.add(p.id);
    out.push(p);
    if (out.length >= limit) break;
  }
  return out;
}
