"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, Sparkles, ShoppingCart, RotateCcw } from "lucide-react";
import { type Product } from "@/lib/sample-data";
import { useCatalog } from "@/lib/catalog-context";
import { useCart } from "@/lib/cart-context";
import { formatMoney, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type Need = "hardware" | "consumables" | "software";

interface Recommendation {
  heading: string;
  note: string;
  productIds: { productId: string; qty: number }[];
  cta?: "quote" | "software";
}

/** Compute a recommendation from the collected answers, using real catalog products. */
function recommend(need: Need, detail: string, products: Product[]): Recommendation {
  const printer = products.find((p) => p.fulfillmentKind === "printer");
  const label = products.find((p) => p.category === "labels");
  const ribbon = products.find((p) => p.category === "ribbons");

  if (need === "hardware") {
    if (detail === "6+") {
      return {
        heading: "Let's build a custom rollout",
        note: "For 6+ stations we'll tailor hardware and pricing for you.",
        productIds: printer ? [{ productId: printer.id, qty: 1 }] : [],
        cta: "quote",
      };
    }
    const printers = detail === "2-5" ? 2 : 1;
    return {
      heading: "Recommended starter setup",
      note: `A printer${printers > 1 ? "s" : ""} with labels and ribbon to get going.`,
      productIds: [
        ...(printer ? [{ productId: printer.id, qty: printers }] : []),
        ...(label ? [{ productId: label.id, qty: printers * 2 }] : []),
        ...(ribbon ? [{ productId: ribbon.id, qty: printers * 2 }] : []),
      ],
    };
  }
  if (need === "consumables") {
    return {
      heading: "Your consumables",
      note: "Labels plus matching ribbon (1 ribbon ≈ 4 label rolls).",
      productIds: [
        ...(label ? [{ productId: label.id, qty: 4 }] : []),
        ...(ribbon ? [{ productId: ribbon.id, qty: 1 }] : []),
      ],
    };
  }
  return {
    heading: "Software plan",
    note: "Pick the plan that matches your number of locations.",
    productIds: [],
    cta: "software",
  };
}

const NEEDS: { key: Need; label: string; emoji: string; hint: string }[] = [
  { key: "hardware", label: "Hardware setup", emoji: "🖨️", hint: "Printers & readers" },
  { key: "consumables", label: "Just consumables", emoji: "🏷️", hint: "Labels & ribbons" },
  { key: "software", label: "Software plan", emoji: "💻", hint: "SimpleRFID software" },
];

const FOLLOWUPS: Record<Need, { label: string; options: { key: string; label: string }[] } | null> = {
  hardware: {
    label: "How many printing stations?",
    options: [
      { key: "1", label: "Just one" },
      { key: "2-5", label: "2–5 stations" },
      { key: "6+", label: "6 or more" },
    ],
  },
  consumables: {
    label: "Which label size do you use?",
    options: [
      { key: "2x1", label: '2" × 1"' },
      { key: "4x2", label: '4" × 2"' },
      { key: "unsure", label: "Not sure" },
    ],
  },
  software: null,
};

export default function HelpMeChoosePage() {
  const router = useRouter();
  const { add } = useCart();
  const { products: catalog, getProduct } = useCatalog();
  const [need, setNeed] = useState<Need | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  const followup = need ? FOLLOWUPS[need] : null;
  const showResult = need && (followup === null || detail);
  const result = showResult ? recommend(need!, detail ?? "", catalog) : null;
  const products: Product[] = result
    ? result.productIds
        .map((p) => getProduct(p.productId))
        .filter((p): p is Product => Boolean(p))
    : [];

  function reset() {
    setNeed(null);
    setDetail(null);
  }

  function addAll() {
    if (!result) return;
    for (const p of result.productIds) add(p.productId, p.qty);
    router.push("/cart");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"
        >
          <ChevronLeft className="h-4 w-4" /> Back
        </Link>
        <div className="mt-3 flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-brand-600" />
          <h1 className="text-2xl font-bold text-ink">Help me choose</h1>
        </div>
        <p className="mt-1 text-ink-muted">
          Answer a couple of questions and we&apos;ll suggest the right products.
        </p>
      </div>

      {/* Step 1 */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <p className="mb-3 font-semibold text-ink">What are you looking for?</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {NEEDS.map((n) => (
            <button
              key={n.key}
              onClick={() => {
                setNeed(n.key);
                setDetail(null);
              }}
              className={cn(
                "rounded-xl border p-4 text-center transition-colors",
                need === n.key
                  ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                  : "border-slate-200 hover:bg-slate-50",
              )}
            >
              <div className="text-3xl">{n.emoji}</div>
              <div className="mt-2 text-sm font-medium text-ink">{n.label}</div>
              <div className="text-xs text-ink-subtle">{n.hint}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Step 2 */}
      {followup && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
          <p className="mb-3 font-semibold text-ink">{followup.label}</p>
          <div className="flex flex-wrap gap-2">
            {followup.options.map((o) => (
              <button
                key={o.key}
                onClick={() => setDetail(o.key)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  detail === o.key
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 text-ink-muted hover:bg-slate-200",
                )}
              >
                {o.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6">
          <h2 className="font-semibold text-ink">{result.heading}</h2>
          <p className="mt-1 text-sm text-ink-muted">{result.note}</p>

          {products.length > 0 && (
            <ul className="mt-4 space-y-2">
              {products.map((p, i) => (
                <li
                  key={p.id}
                  className="flex items-center gap-3 rounded-lg bg-white p-3"
                >
                  {p.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-10 w-10 shrink-0 rounded-lg bg-[#f5f5f7] object-contain p-1"
                    />
                  ) : (
                    <span className="text-xl">{p.image}</span>
                  )}
                  <span className="flex-1 text-sm font-medium text-ink">
                    {p.name} × {result.productIds[i].qty}
                  </span>
                  <span className="text-sm text-ink-muted">
                    {formatMoney(p.priceCents)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            {products.length > 0 && (
              <Button onClick={addAll}>
                <ShoppingCart className="h-4 w-4" /> Add all to cart
              </Button>
            )}
            {result.cta === "software" && (
              <Link href="/products">
                <Button>See software plans</Button>
              </Link>
            )}
            {result.cta === "quote" && (
              <Button variant="secondary">Request a custom quote</Button>
            )}
            <Button variant="ghost" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> Start over
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
