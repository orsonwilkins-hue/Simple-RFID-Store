"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, Repeat, ShoppingCart } from "lucide-react";
import type { Product } from "@/lib/sample-data";
import { CATEGORY_LABELS } from "@/lib/sample-data";
import { formatMoney } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { addConsumableSubscription } from "@/lib/subscriptions";

export function ProductDetail({ product }: { product: Product }) {
  const { add } = useCart();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [subscribe, setSubscribe] = useState(false);

  function addToCart() {
    add(product.id, qty);
    if (subscribe && product.subscribable) {
      addConsumableSubscription(product.id, qty);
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

        {/* Subscribe toggle (consumables only) */}
        {product.subscribable && (
          <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
            <input
              type="checkbox"
              checked={subscribe}
              onChange={(e) => setSubscribe(e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
            <span className="text-sm text-ink">
              Subscribe & save the hassle — auto-ship monthly.{" "}
              <span className="text-ink-subtle">
                (You can cancel consumable subscriptions yourself anytime.)
              </span>
            </span>
          </label>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" onClick={addToCart}>
            <ShoppingCart className="h-4 w-4" />{" "}
            {subscribe ? "Subscribe & add to cart" : "Add to cart"}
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
        </div>
      </div>
    </div>
  );
}
