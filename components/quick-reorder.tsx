"use client";

import { useRouter } from "next/navigation";
import { Repeat, Plus } from "lucide-react";
import { PAST_ORDERS, getProduct } from "@/lib/sample-data";
import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/utils";

/** Build a "most frequently ordered" list from sample order history. */
function frequentProductIds(): string[] {
  const counts = new Map<string, number>();
  for (const order of PAST_ORDERS) {
    for (const line of order.lines) {
      counts.set(line.productId, (counts.get(line.productId) ?? 0) + line.qty);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);
}

export function QuickReorder() {
  const { add } = useCart();
  const router = useRouter();
  const frequent = frequentProductIds()
    .map(getProduct)
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .slice(0, 4);

  const lastOrder = PAST_ORDERS[0];

  function reorderLast() {
    for (const line of lastOrder.lines) add(line.productId, line.qty);
    router.push("/cart");
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">Your usual orders</h2>
          <p className="text-sm text-ink-muted">
            One click to add the things you reorder most.
          </p>
        </div>
        <Button variant="outline" onClick={reorderLast}>
          <Repeat className="h-4 w-4" /> Reorder last order ({lastOrder.id})
        </Button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {frequent.map((product) => (
          <div
            key={product.id}
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-3"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-2xl">
              <span aria-hidden>{product.image}</span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">
                {product.name}
              </p>
              <p className="text-xs text-ink-subtle">
                {formatMoney(product.priceCents)}
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Add ${product.name}`}
              onClick={() => add(product.id, 1)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        ))}
      </div>
    </section>
  );
}
