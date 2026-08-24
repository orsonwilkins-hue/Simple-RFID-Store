"use client";

import Link from "next/link";
import { Repeat } from "lucide-react";
import type { Product } from "@/lib/sample-data";
import { formatMoney } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";

/**
 * Product tile — "part of the page" style (à la 7 Brew): no card box, the product
 * image floats on the page background, with centered name + description below.
 * Images sit on the same neutral the page uses, so they read as one surface.
 */
export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  return (
    <div className="group flex flex-col items-center text-center">
      <Link href={`/products/${product.id}`} className="flex w-full flex-col items-center">
        {/* Image floats directly on the page — no border, no panel */}
        <div className="flex h-44 w-full items-center justify-center">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={product.name}
              className="max-h-full max-w-[85%] object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-[1.06]"
            />
          ) : (
            <span aria-hidden className="text-7xl">
              {product.image}
            </span>
          )}
        </div>

        {/* Badges (reserve space so names line up across the grid) */}
        <div className="mt-4 flex min-h-[1.25rem] items-center justify-center gap-1.5">
          {product.popular && <Badge tone="brand">Popular</Badge>}
          {product.subscribable && (
            <Badge tone="green">
              <Repeat className="mr-1 h-3 w-3" /> Subscribe
            </Badge>
          )}
        </div>

        <h3 className="mt-1 text-base font-bold uppercase tracking-wide text-ink transition-colors group-hover:text-brand-700">
          {product.name}
        </h3>
        <p className="mt-1.5 line-clamp-2 max-w-[16rem] text-sm text-ink-muted">
          {product.blurb}
        </p>
      </Link>

      <div className="mt-3 flex flex-col items-center gap-2.5">
        <span className="text-lg font-semibold text-ink">
          {formatMoney(product.priceCents)}
          <span className="ml-1 text-xs font-normal text-ink-subtle">
            / {product.unit}
          </span>
        </span>
        <Button size="sm" onClick={() => add(product.id, 1)}>
          Add to cart
        </Button>
      </div>
    </div>
  );
}
