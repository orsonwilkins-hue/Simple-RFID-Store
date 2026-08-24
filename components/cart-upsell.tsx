"use client";

import { Plus } from "lucide-react";
import { recommendForCart } from "@/lib/demo";
import { useCart } from "@/lib/cart-context";
import { useCatalog } from "@/lib/catalog-context";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/** Cross-sell suggestions based on the categories in the cart (real catalog
 *  products — a compatibility suggestion, not a claim about purchase history). */
export function CartUpsell() {
  const { items, add } = useCart();
  const { products } = useCatalog();
  const recs = recommendForCart(products, items.map((i) => i.productId));
  if (recs.length === 0) return null;

  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <h2 className="mb-3 font-semibold text-ink">You may also need</h2>
      <ul className="space-y-3">
        {recs.map((product) => (
          <li key={product.id} className="flex items-center gap-3">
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
                {formatMoney(product.priceCents)}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => add(product.id, 1)}>
              <Plus className="h-4 w-4" /> Add
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
