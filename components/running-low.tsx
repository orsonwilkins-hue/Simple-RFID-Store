"use client";

import { AlertTriangle, Plus } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useCatalog } from "@/lib/catalog-context";
import { deriveRunningLow } from "@/lib/demo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** "You're running low" smart-reorder suggestions with consumption bars. */
export function RunningLow() {
  const { add } = useCart();
  const { products } = useCatalog();
  const low = deriveRunningLow(products);
  if (low.length === 0) return null;

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
      <div className="mb-4 flex items-center gap-2">
        <AlertTriangle className="h-5 w-5 text-amber-600" />
        <h2 className="text-lg font-semibold text-ink">Running low</h2>
        <span className="text-sm text-ink-muted">
          Based on your printing activity — reorder before you run out.
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {low.map((c) => {
          const product = c.product;
          const critical = c.percentRemaining <= 15;
          return (
            <div
              key={product.id}
              className="rounded-xl border border-amber-200 bg-white p-4"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-[#f5f5f7] text-xl">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain p-1" />
                  ) : (
                    <span aria-hidden>{product.image}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {product.name}
                  </p>
                  <p className="text-xs text-ink-subtle">
                    ~{c.daysLeft} days left
                  </p>
                </div>
              </div>

              <div className="mt-3">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      critical ? "bg-red-500" : "bg-amber-500",
                    )}
                    style={{ width: `${c.percentRemaining}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-ink-subtle">
                  {c.percentRemaining}% remaining
                </p>
              </div>

              <Button
                size="sm"
                className="mt-3 w-full"
                onClick={() => add(product.id, 1)}
              >
                <Plus className="h-4 w-4" /> Reorder now
              </Button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
