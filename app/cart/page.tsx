"use client";

import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, Repeat } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useCatalog } from "@/lib/catalog-context";
import { formatMoney } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CartUpsell } from "@/components/cart-upsell";
import { CADENCES } from "@/lib/subscription-cadences";

export default function CartPage() {
  const { items, setQty, remove, subtotalCents, cadence, setCadence, toggleSubscribe } =
    useCart();
  const { getProduct } = useCatalog();
  const anySubscribed = items.some((i) => i.subscribe);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100">
          <ShoppingBag className="h-6 w-6 text-ink-subtle" />
        </div>
        <h1 className="text-xl font-semibold text-ink">Your cart is empty</h1>
        <p className="mt-1 text-ink-muted">
          Add labels, ribbons, or hardware to get started.
        </p>
        <Link href="/products" className="mt-6 inline-block">
          <Button>Browse products</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <h1 className="mb-4 text-2xl font-bold text-ink">Cart</h1>
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {items.map((item) => {
            const product = getProduct(item.productId);
            if (!product) return null;
            return (
              <div key={item.productId} className="flex items-center gap-4 p-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#f5f5f7] text-2xl">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <span aria-hidden>{product.image}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/products/${product.id}`}
                    className="font-medium text-ink hover:text-brand-700"
                  >
                    {product.name}
                  </Link>
                  <p className="text-sm text-ink-subtle">
                    {formatMoney(product.priceCents)} / {product.unit}
                  </p>
                  {(product.category === "labels" ||
                    product.category === "ribbons") && (
                    <label className="mt-1.5 flex cursor-pointer items-center gap-1.5 text-xs text-ink-muted">
                      <input
                        type="checkbox"
                        checked={Boolean(item.subscribe)}
                        onChange={() => toggleSubscribe(item.productId)}
                        className="h-3.5 w-3.5 accent-brand-600"
                      />
                      <Repeat className="h-3 w-3" /> Auto-ship on a subscription
                    </label>
                  )}
                </div>
                <div className="inline-flex items-center rounded-lg border border-slate-300">
                  <button
                    className="flex h-9 w-9 items-center justify-center text-ink-muted hover:bg-slate-50"
                    onClick={() => setQty(item.productId, item.qty - 1)}
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-9 text-center text-sm font-medium">
                    {item.qty}
                  </span>
                  <button
                    className="flex h-9 w-9 items-center justify-center text-ink-muted hover:bg-slate-50"
                    onClick={() => setQty(item.productId, item.qty + 1)}
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="w-24 text-right font-medium text-ink">
                  {formatMoney(product.priceCents * item.qty)}
                </div>
                <button
                  className="text-ink-subtle hover:text-red-600"
                  onClick={() => remove(item.productId)}
                  aria-label={`Remove ${product.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
        <CartUpsell />
      </div>

      {/* Summary */}
      <aside className="lg:col-span-1">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="font-semibold text-ink">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="font-medium text-ink">
                {formatMoney(subtotalCents)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-muted">Shipping</dt>
              <dd className="text-ink-subtle">Calculated at checkout</dd>
            </div>
          </dl>

          {anySubscribed && (
            <div className="mt-4 rounded-lg border border-brand-200 bg-brand-50 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-sm font-medium text-brand-800">
                  Auto-ship every:
                </label>
                <select
                  value={cadence}
                  onChange={(e) => setCadence(e.target.value)}
                  className="rounded-lg border border-brand-200 bg-white px-2 py-1 text-sm outline-none"
                >
                  {CADENCES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 text-xs text-brand-800/80">
                All items you set to auto-ship share this one billing cycle for now.
                After you order, you can change the cycle for any single item — or
                cancel it — under <span className="font-medium">My Account →
                Subscriptions</span>.
              </p>
            </div>
          )}

          <Link href="/checkout" className="mt-5 block">
            <Button size="lg" className="w-full">
              Proceed to checkout
            </Button>
          </Link>
          <Link
            href="/products"
            className="mt-3 block text-center text-sm text-brand-700 hover:underline"
          >
            Continue shopping
          </Link>
        </div>
      </aside>
    </div>
  );
}
