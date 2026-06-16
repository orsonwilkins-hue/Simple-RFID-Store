"use client";

import Link from "next/link";
import { Repeat } from "lucide-react";
import type { Product } from "@/lib/sample-data";
import { formatMoney } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <Link href={`/products/${product.id}`} className="group">
        <div className="mb-3 flex h-28 items-center justify-center overflow-hidden rounded-lg bg-slate-50 text-5xl">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-full w-full object-contain p-2"
            />
          ) : (
            <span aria-hidden>{product.image}</span>
          )}
        </div>
        <div className="mb-1 flex items-center gap-2">
          {product.popular && <Badge tone="brand">Popular</Badge>}
          {product.subscribable && (
            <Badge tone="green">
              <Repeat className="mr-1 h-3 w-3" /> Subscribe
            </Badge>
          )}
        </div>
        <h3 className="font-semibold text-ink group-hover:text-brand-700">
          {product.name}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{product.blurb}</p>
      </Link>
      <div className="mt-4 flex items-center justify-between">
        <div>
          <span className="text-lg font-semibold text-ink">
            {formatMoney(product.priceCents)}
          </span>
          <span className="ml-1 text-xs text-ink-subtle">/ {product.unit}</span>
        </div>
        <Button size="sm" onClick={() => add(product.id, 1)}>
          Add
        </Button>
      </div>
    </div>
  );
}
