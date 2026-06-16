"use client";

import { PackagePlus } from "lucide-react";
import type { Product } from "@/lib/sample-data";
import { useCatalog } from "@/lib/catalog-context";
import { deriveBundles, type DemoBundle } from "@/lib/demo";
import { useCart } from "@/lib/cart-context";
import { formatMoney } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function BundleCard({
  bundle,
  getProduct,
}: {
  bundle: DemoBundle;
  getProduct: (id: string) => Product | undefined;
}) {
  const { add } = useCart();
  const list = bundle.lines.reduce((sum, l) => {
    const p = getProduct(l.productId);
    return sum + (p ? p.priceCents * l.qty : 0);
  }, 0);
  const savings = list - bundle.priceCents;

  function addBundle() {
    for (const line of bundle.lines) add(line.productId, line.qty);
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-50 text-2xl">
          <span aria-hidden>{bundle.image}</span>
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-ink">{bundle.name}</h3>
          <p className="mt-0.5 text-sm text-ink-muted">{bundle.description}</p>
        </div>
        {savings > 0 && <Badge tone="green">Save {formatMoney(savings)}</Badge>}
      </div>

      <ul className="mt-3 space-y-1 text-sm text-ink-muted">
        {bundle.lines.map((l) => (
          <li key={l.productId}>
            {getProduct(l.productId)?.name ?? l.productId} × {l.qty}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center justify-between">
        <div>
          <span className="text-lg font-semibold text-ink">
            {formatMoney(bundle.priceCents)}
          </span>
          {savings > 0 && (
            <span className="ml-2 text-sm text-ink-subtle line-through">
              {formatMoney(list)}
            </span>
          )}
        </div>
        <Button size="sm" onClick={addBundle}>
          <PackagePlus className="h-4 w-4" /> Add bundle
        </Button>
      </div>
    </div>
  );
}

export function Bundles() {
  const { products, getProduct } = useCatalog();
  const bundles = deriveBundles(products);
  if (bundles.length === 0) return null;
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold text-ink">Bundles &amp; save</h2>
        <p className="text-sm text-ink-muted">
          Common combinations packaged at a discount.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {bundles.map((bundle) => (
          <BundleCard key={bundle.id} bundle={bundle} getProduct={getProduct} />
        ))}
      </div>
    </section>
  );
}
