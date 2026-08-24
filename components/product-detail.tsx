"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Repeat, ShoppingCart, Loader2 } from "lucide-react";
import type { Product } from "@/lib/sample-data";
import { CATEGORY_LABELS } from "@/lib/sample-data";
import { formatMoney, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";

export function ProductDetail({ product }: { product: Product }) {
  const { add } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [subscribe, setSubscribe] = useState(false);
  const [interval, setInterval] = useState<"month" | "quarter">("month");
  const [subLoading, setSubLoading] = useState(false);

  function addToCart() {
    add(product.id, qty);
  }

  // Real recurring subscription via Stripe (auto-ship). Redirects to Stripe.
  async function subscribeNow() {
    setSubLoading(true);
    try {
      const res = await fetch("/api/checkout/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          qty,
          interval,
          email: user?.email,
        }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error(data.error ?? "Could not start subscription");
      }
    } catch (err) {
      alert(`Subscription error: ${(err as Error).message}`);
      setSubLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="flex h-72 items-center justify-center overflow-hidden rounded-2xl bg-white text-8xl shadow-card">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-contain p-4"
          />
        ) : (
          <span aria-hidden>{product.image}</span>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center gap-2">
          <Badge tone="neutral">{CATEGORY_LABELS[product.category]}</Badge>
          {product.subscribable && (
            <Badge tone="green">
              <Repeat className="mr-1 h-3 w-3" /> Subscription available
            </Badge>
          )}
        </div>
        <h1 className="text-2xl font-bold text-ink">{product.name}</h1>
        <p className="mt-3 text-ink-muted">{product.description}</p>

        <div className="mt-5 text-2xl font-semibold text-ink">
          {formatMoney(product.priceCents)}
          <span className="ml-1 text-sm font-normal text-ink-subtle">
            / {product.unit}
          </span>
        </div>

        {product.compatibleWith && product.compatibleWith.length > 0 && (
          <p className="mt-3 text-sm text-ink-muted">
            <span className="font-medium text-ink">Compatible with:</span>{" "}
            {product.compatibleWith.join(", ")}
          </p>
        )}

        {/* Quantity */}
        <div className="mt-6 flex items-center gap-4">
          <div className="inline-flex items-center rounded-lg border border-slate-300">
            <button
              className="flex h-10 w-10 items-center justify-center text-ink-muted hover:bg-slate-50"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-medium">{qty}</span>
            <button
              className="flex h-10 w-10 items-center justify-center text-ink-muted hover:bg-slate-50"
              onClick={() => setQty((q) => q + 1)}
              aria-label="Increase quantity"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <span className="text-sm text-ink-subtle">
            {product.unit} × {qty}
          </span>
        </div>

        {/* Subscribe (consumables only) — real recurring billing via Stripe */}
        {product.subscribable && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-white p-3">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={subscribe}
                onChange={(e) => setSubscribe(e.target.checked)}
                className="h-4 w-4 accent-brand-600"
              />
              <span className="text-sm text-ink">
                Subscribe &amp; auto-ship — never run out.{" "}
                <span className="text-ink-subtle">(Cancel anytime.)</span>
              </span>
            </label>
            {subscribe && (
              <div className="mt-3 flex items-center gap-2 pl-7">
                {(
                  [
                    { key: "month", label: "Monthly" },
                    { key: "quarter", label: "Every 3 months" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.key}
                    onClick={() => setInterval(opt.key)}
                    className={cn(
                      "rounded-lg border px-3 py-1.5 text-sm transition-colors",
                      interval === opt.key
                        ? "border-brand-600 bg-brand-50 text-brand-700"
                        : "border-slate-200 text-ink-muted hover:bg-slate-50",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {subscribe ? (
            <Button size="lg" onClick={subscribeNow} disabled={subLoading}>
              {subLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Starting…
                </>
              ) : (
                <>
                  <Repeat className="h-4 w-4" /> Subscribe ·{" "}
                  {formatMoney(product.priceCents * qty)}
                  {interval === "quarter" ? " / 3 mo" : " / mo"}
                </>
              )}
            </Button>
          ) : (
            <>
              <Button size="lg" onClick={addToCart}>
                <ShoppingCart className="h-4 w-4" /> Add to cart
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  addToCart();
                  router.push("/cart");
                }}
              >
                Buy now
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
