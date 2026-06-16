import "server-only";
import Stripe from "stripe";
import { serverConfig } from "./config";
import {
  PRODUCTS as SAMPLE_PRODUCTS,
  type Product,
  type ProductCategory,
  type FulfillmentKind,
} from "./sample-data";

/**
 * Catalog source of truth = Stripe (per PLAN.md). This reads the live Stripe
 * product catalog and maps it into the store's `Product` shape, reusing the SAME
 * metadata the quote tool already uses (category / type / sku / images) so there's
 * one place to manage products. Falls back to the sample catalog when no Stripe
 * key is set, so the app still runs with zero config.
 *
 * V1 scope decision: show every viable PHYSICAL good (labels, ribbons, hardware,
 * readers, printers) as its own listing. Backend items (fees, financing, setup,
 * custom products, integrations, software subs, trial kits) are excluded.
 * `display_in` is intentionally ignored for the store (it only governs the quote
 * tool); we may add storefront-specific rules later.
 */

// Stripe metadata keys/values have stray spaces and typos in the real data, so
// everything is trimmed/lowercased before matching.
const norm = (v: unknown) => (v ?? "").toString().trim();
const lower = (v: unknown) => norm(v).toLowerCase();

/** Map the quote tool's `category` metadata to a storefront category, or null to exclude. */
function toStoreCategory(category: string): ProductCategory | null {
  switch (lower(category)) {
    case "label":
      return "labels";
    case "ribbon":
      return "ribbons";
    case "hardware":
    case "rfid reader":
      return "hardware";
    default:
      return null; // custom product, trial, addon, fees, software, integration, …
  }
}

/** Derive the dashboard fulfillment bucket from existing category + type metadata. */
function toFulfillmentKind(category: string, type: string): FulfillmentKind {
  const c = lower(category);
  if (c === "label") return "label";
  if (c === "ribbon") return "ribbon";
  // hardware / RFID reader → printer vs reader, based on `type`
  return lower(type).includes("printer") ? "printer" : "reader";
}

const EMOJI: Record<ProductCategory, string> = {
  labels: "🏷️",
  ribbons: "🎞️",
  hardware: "📟",
  accessories: "🔌",
};

const UNIT: Record<ProductCategory, string> = {
  labels: "per roll",
  ribbons: "per roll",
  hardware: "each",
  accessories: "each",
};

function mapProduct(
  product: Stripe.Product,
  price: Stripe.Price | undefined,
): Product | null {
  if (!price || price.unit_amount == null) return null; // need a one-time-ish price
  const category = toStoreCategory(norm(product.metadata.category));
  if (!category) return null; // out of storefront scope

  const type = norm(product.metadata.type);
  const sku = norm(product.metadata.sku) || undefined;
  // Image: Stripe `images` first, then the metadata "Image 1" the quote tool uses.
  const imageUrl =
    product.images?.[0] || norm(product.metadata["Image 1"]) || undefined;
  const desc = norm(product.description);

  return {
    id: product.id, // Stripe product id is the canonical id
    name: norm(product.name),
    category,
    blurb: desc ? desc.slice(0, 120) : norm(product.name),
    description: desc,
    priceCents: price.unit_amount,
    unit: UNIT[category],
    image: EMOJI[category],
    imageUrl,
    subscribable: category === "labels" || category === "ribbons",
    sku,
    stripeProductId: product.id,
    stripePriceId: price.id,
    fulfillmentKind: toFulfillmentKind(norm(product.metadata.category), type),
  };
}

let _cache: { at: number; products: Product[] } | null = null;
const CACHE_MS = 60_000;

/** Live, mapped, in-scope storefront catalog (Stripe), or sample data as fallback. */
export async function getCatalog(): Promise<Product[]> {
  if (!serverConfig.stripe.enabled) return SAMPLE_PRODUCTS;
  if (_cache && Date.now() - _cache.at < CACHE_MS) return _cache.products;

  const stripe = new Stripe(serverConfig.stripe.secretKey);

  // Pull all active products + prices (paginated), then join.
  const products: Stripe.Product[] = [];
  for await (const p of stripe.products.list({ active: true, limit: 100 })) {
    products.push(p);
  }
  const priceByProduct = new Map<string, Stripe.Price>();
  for await (const price of stripe.prices.list({ active: true, limit: 100 })) {
    if (!price.recurring && price.unit_amount != null) {
      const pid = typeof price.product === "string" ? price.product : price.product.id;
      // keep the first one-time price we see per product
      if (!priceByProduct.has(pid)) priceByProduct.set(pid, price);
    }
  }

  const mapped = products
    .map((p) => mapProduct(p, priceByProduct.get(p.id)))
    .filter((p): p is Product => p !== null)
    .sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));

  _cache = { at: Date.now(), products: mapped };
  return mapped;
}

/** Single product by id (Stripe product id), from the live catalog. */
export async function getCatalogProduct(id: string): Promise<Product | undefined> {
  return (await getCatalog()).find((p) => p.id === id);
}
