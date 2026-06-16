"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Landmark, CreditCard, Building2, Loader2, Truck } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useCatalog } from "@/lib/catalog-context";
import { SAMPLE_USER } from "@/lib/sample-data";
import { addOrder } from "@/lib/orders";
import { formatMoney, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { ShippingRate } from "@/lib/providers/types";

type PayMethod = "ach" | "card" | "wire";

const CARD_SURCHARGE_RATE = 0.03;

const METHODS: {
  key: PayMethod;
  label: string;
  hint: string;
  icon: typeof Landmark;
}[] = [
  { key: "ach", label: "Bank account (ACH)", hint: "No fee · recommended", icon: Landmark },
  { key: "card", label: "Credit card", hint: "+3% processing fee", icon: CreditCard },
  { key: "wire", label: "Bank transfer / wire", hint: "For international", icon: Building2 },
];

export default function CheckoutPage() {
  const { items, subtotalCents, clear } = useCart();
  const { getProduct } = useCatalog();
  const router = useRouter();
  const [method, setMethod] = useState<PayMethod>("ach");
  const [loading, setLoading] = useState(false);

  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [rateIdx, setRateIdx] = useState(0);
  const [ratesLoading, setRatesLoading] = useState(true);

  // Fetch shipping options once we know the cart contents.
  useEffect(() => {
    if (items.length === 0) {
      setRatesLoading(false);
      return;
    }
    let cancelled = false;
    setRatesLoading(true);
    fetch("/api/shipping/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setRates(data.rates ?? []);
        setRateIdx(0);
      })
      .catch(() => !cancelled && setRates([]))
      .finally(() => !cancelled && setRatesLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const [promoInput, setPromoInput] = useState("");
  const [promo, setPromo] = useState<{
    valid: boolean;
    label?: string;
    discountCents: number;
    message?: string;
  } | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);

  const shippingCents = rates[rateIdx]?.amountCents ?? 0;
  const discountCents = promo?.valid ? promo.discountCents : 0;
  const { surchargeCents, totalCents } = useMemo(() => {
    const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
    const surcharge =
      method === "card" ? Math.round(discountedSubtotal * CARD_SURCHARGE_RATE) : 0;
    return {
      surchargeCents: surcharge,
      totalCents: discountedSubtotal + shippingCents + surcharge,
    };
  }, [subtotalCents, discountCents, method, shippingCents]);

  async function applyPromo() {
    setPromoLoading(true);
    try {
      const res = await fetch("/api/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoInput, subtotalCents }),
      });
      setPromo(await res.json());
    } catch {
      setPromo({ valid: false, discountCents: 0, message: "Could not validate" });
    } finally {
      setPromoLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="py-16 text-center text-ink-muted">
        Your cart is empty.{" "}
        <a href="/products" className="text-brand-700 hover:underline">
          Browse products
        </a>
        .
      </div>
    );
  }

  async function pay() {
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          method,
          shippingCents,
          promoCode: promo?.valid ? promoInput : undefined,
        }),
      });
      const data = await res.json();
      if (data.url) {
        addOrder({
          lines: items.map((i) => ({ productId: i.productId, qty: i.qty })),
          totalCents,
          method,
          company: SAMPLE_USER.company,
        });
        if (data.mock) clear();
        window.location.href = data.url;
      } else {
        throw new Error(data.error ?? "Checkout failed");
      }
    } catch (err) {
      alert(`Checkout error: ${(err as Error).message}`);
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <h1 className="text-2xl font-bold text-ink">Checkout</h1>

        {/* Shipping address */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold text-ink">Ship to</h2>
          <div className="text-sm text-ink-muted">
            <p className="font-medium text-ink">{SAMPLE_USER.company}</p>
            <p>{SAMPLE_USER.location}</p>
            <p>1842 Market Street, Suite 200</p>
            <p>Denver, CO 80202</p>
          </div>
        </section>

        {/* Shipping options */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold text-ink">Shipping method</h2>
          {ratesLoading ? (
            <p className="flex items-center gap-2 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin" /> Getting live rates…
            </p>
          ) : (
            <div className="space-y-2">
              {rates.map((rate, i) => {
                const active = rateIdx === i;
                return (
                  <button
                    key={`${rate.carrier}-${rate.service}`}
                    onClick={() => setRateIdx(i)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                      active
                        ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                        : "border-slate-200 hover:bg-slate-50",
                    )}
                  >
                    <Truck className="h-5 w-5 text-brand-700" />
                    <span className="flex-1">
                      <span className="block text-sm font-medium text-ink">
                        {rate.carrier} · {rate.service}
                      </span>
                      <span className="block text-xs text-ink-subtle">
                        {rate.estDays
                          ? `Est. ${rate.estDays} business day${rate.estDays > 1 ? "s" : ""}`
                          : "Delivery estimate at fulfillment"}
                      </span>
                    </span>
                    <span className="text-sm font-medium text-ink">
                      {formatMoney(rate.amountCents)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Payment */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold text-ink">Payment method</h2>
          <div className="space-y-2">
            {METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.key;
              return (
                <button
                  key={m.key}
                  onClick={() => setMethod(m.key)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                    active
                      ? "border-brand-600 bg-brand-50 ring-1 ring-brand-600"
                      : "border-slate-200 hover:bg-slate-50",
                  )}
                >
                  <Icon className="h-5 w-5 text-brand-700" />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-ink">
                      {m.label}
                    </span>
                    <span className="block text-xs text-ink-subtle">{m.hint}</span>
                  </span>
                  <span
                    className={cn(
                      "h-4 w-4 rounded-full border",
                      active ? "border-brand-600 bg-brand-600" : "border-slate-300",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:col-span-1">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="font-semibold text-ink">Order summary</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {items.map((item) => {
              const product = getProduct(item.productId);
              if (!product) return null;
              return (
                <li key={item.productId} className="flex justify-between gap-2">
                  <span className="text-ink-muted">
                    {product.name} × {item.qty}
                  </span>
                  <span className="font-medium text-ink">
                    {formatMoney(product.priceCents * item.qty)}
                  </span>
                </li>
              );
            })}
          </ul>

          {/* Promo code */}
          <div className="mt-4 flex gap-2">
            <input
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder="Promo code"
              className="h-9 flex-1 rounded-lg border border-slate-300 px-3 text-sm uppercase outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={applyPromo}
              disabled={promoLoading || !promoInput.trim()}
            >
              Apply
            </Button>
          </div>
          {promo && (
            <p
              className={cn(
                "mt-1 text-xs",
                promo.valid ? "text-emerald-700" : "text-red-600",
              )}
            >
              {promo.valid ? `${promo.label} applied` : promo.message}
            </p>
          )}

          <dl className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd className="text-ink">{formatMoney(subtotalCents)}</dd>
            </div>
            {discountCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-emerald-700">
                  Discount{promo?.label ? ` (${promo.label})` : ""}
                </dt>
                <dd className="text-emerald-700">−{formatMoney(discountCents)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-ink-muted">Shipping</dt>
              <dd className="text-ink">
                {shippingCents ? formatMoney(shippingCents) : "—"}
              </dd>
            </div>
            {surchargeCents > 0 && (
              <div className="flex justify-between">
                <dt className="text-ink-muted">Card processing (3%)</dt>
                <dd className="text-ink">{formatMoney(surchargeCents)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
              <dt>Total</dt>
              <dd>{formatMoney(totalCents)}</dd>
            </div>
          </dl>
          <Button
            size="lg"
            className="mt-5 w-full"
            onClick={pay}
            disabled={loading || ratesLoading}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Redirecting…
              </>
            ) : (
              <>Pay {formatMoney(totalCents)}</>
            )}
          </Button>
          <p className="mt-3 text-center text-xs text-ink-subtle">
            Secured by Stripe · test mode · no real charges
          </p>
        </div>
      </aside>
    </div>
  );
}
