"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Loader2,
  Truck,
  Mail,
  MapPin,
  Pencil,
  CheckCircle2,
  Lock,
  Landmark,
  CreditCard,
} from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useCatalog } from "@/lib/catalog-context";
import { addOrder } from "@/lib/orders";
import { formatMoney, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { ShippingRate } from "@/lib/providers/types";
import { CADENCES, cadenceByKey } from "@/lib/subscription-cadences";

const CARD_SURCHARGE_RATE = 0.03;

interface Address {
  name: string;
  street1: string;
  street2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

const EMPTY_ADDRESS: Address = {
  name: "",
  street1: "",
  street2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "US",
};

function addressComplete(a: Address): boolean {
  return Boolean(a.street1 && a.city && a.state && a.postalCode);
}

export default function CheckoutPage() {
  const { items, subtotalCents, clear } = useCart();
  const { getProduct } = useCatalog();
  const [loading, setLoading] = useState(false);
  // Payment-method TYPE (not card details) — chosen here so the 3% card fee can be
  // applied; the actual details are entered securely on Stripe's hosted page.
  const [method, setMethod] = useState<"ach" | "card">("ach");
  // Cart items the customer chose to put on auto-ship, + the shared cadence.
  const [subscribeIds, setSubscribeIds] = useState<Set<string>>(new Set());
  const [cadence, setCadence] = useState("monthly");
  const anySubscribed = subscribeIds.size > 0;
  function toggleSubscribe(id: string) {
    setSubscribeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // ── Identity + shipping address ──────────────────────────────────────────
  // Interim identity: the customer gives their email, we look them up in Stripe
  // and prefill the address they used paying through the quote tool. SSO will later
  // replace "type your email" with the logged-in user — same downstream flow.
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState<Address>(EMPTY_ADDRESS);
  const [lookup, setLookup] = useState<"idle" | "loading" | "found" | "none">(
    "idle",
  );
  const [editingAddress, setEditingAddress] = useState(false);
  // Confirmed = address is locked in and we can rate + pay against it.
  const [addressConfirmed, setAddressConfirmed] = useState(false);

  async function lookupCustomer() {
    const e = email.trim();
    if (!e.includes("@")) return;
    setLookup("loading");
    try {
      const res = await fetch("/api/customer/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: e }),
      });
      const data = await res.json();
      if (data.found && data.shipping?.postalCode) {
        setAddress({ ...EMPTY_ADDRESS, ...data.shipping, name: data.name ?? data.shipping.name ?? "" });
        setLookup("found");
        setEditingAddress(false); // show "is this correct?" summary
      } else {
        setAddress((a) => ({ ...a, name: data.name ?? a.name }));
        setLookup("none");
        setEditingAddress(true); // show blank form
      }
    } catch {
      setLookup("none");
      setEditingAddress(true);
    }
  }

  // ── Shipping rates (fetched once we have a confirmed destination) ─────────
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [rateIdx, setRateIdx] = useState(0);
  const [ratesLoading, setRatesLoading] = useState(false);

  useEffect(() => {
    if (!addressConfirmed || items.length === 0 || !addressComplete(address)) {
      return;
    }
    let cancelled = false;
    setRatesLoading(true);
    fetch("/api/shipping/rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, to: address }),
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
  }, [addressConfirmed, address.postalCode, address.state, address.city, items.length]);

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
    const surcharge = method === "card" ? Math.round(discountedSubtotal * CARD_SURCHARGE_RATE) : 0;
    return { surchargeCents: surcharge, totalCents: discountedSubtotal + shippingCents + surcharge };
  }, [subtotalCents, discountCents, shippingCents, method]);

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

  const canPay =
    addressConfirmed &&
    addressComplete(address) &&
    !ratesLoading &&
    rates.length > 0 &&
    !loading;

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
          shippingRate: rates[rateIdx]
            ? {
                rateId: rates[rateIdx].rateId,
                carrier: rates[rateIdx].carrier,
                service: rates[rateIdx].service,
              }
            : undefined,
          email: email.trim(),
          shipping: address,
          promoCode: promo?.valid ? promoInput : undefined,
          subscribeProductIds: anySubscribed ? Array.from(subscribeIds) : undefined,
          cadence: anySubscribed ? cadence : undefined,
        }),
      });
      const data = await res.json();
      if (data.url) {
        addOrder({
          lines: items.map((i) => ({ productId: i.productId, qty: i.qty })),
          totalCents,
          method,
          company: address.name || email.trim() || "Storefront order",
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

        {/* Email / identity */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink">
            <Mail className="h-4 w-4 text-brand-600" /> Your email
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => lookup === "idle" && email.includes("@") && lookupCustomer()}
              placeholder="you@company.com"
              className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
            <Button
              variant="outline"
              onClick={lookupCustomer}
              disabled={!email.includes("@") || lookup === "loading"}
            >
              {lookup === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Checking…
                </>
              ) : (
                "Continue"
              )}
            </Button>
          </div>
          {lookup === "found" && (
            <p className="mt-2 flex items-center gap-1 text-xs text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" /> We found your saved shipping
              address — please confirm it below.
            </p>
          )}
          {lookup === "none" && (
            <p className="mt-2 text-xs text-ink-subtle">
              No saved address on file — enter where we should ship.
            </p>
          )}
        </section>

        {/* Shipping address */}
        {lookup !== "idle" && (
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink">
              <MapPin className="h-4 w-4 text-brand-600" /> Ship to
            </h2>

            {!editingAddress && addressComplete(address) ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-ink">
                  {address.name && <p className="font-medium">{address.name}</p>}
                  <p>{address.street1}</p>
                  {address.street2 && <p>{address.street2}</p>}
                  <p>
                    {address.city}, {address.state} {address.postalCode}
                  </p>
                  <p>{address.country}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!addressConfirmed && (
                    <Button onClick={() => setAddressConfirmed(true)}>
                      <CheckCircle2 className="h-4 w-4" /> Yes, ship here
                    </Button>
                  )}
                  {addressConfirmed && (
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> Shipping here
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditingAddress(true);
                      setAddressConfirmed(false);
                    }}
                  >
                    <Pencil className="h-4 w-4" /> Use a different address
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <AddressForm address={address} onChange={setAddress} />
                <Button
                  onClick={() => {
                    if (addressComplete(address)) {
                      setEditingAddress(false);
                      setAddressConfirmed(true);
                    }
                  }}
                  disabled={!addressComplete(address)}
                >
                  Use this address
                </Button>
              </div>
            )}
          </section>
        )}

        {/* Shipping options */}
        {addressConfirmed && (
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 font-semibold text-ink">Shipping method</h2>
            {ratesLoading ? (
              <p className="flex items-center gap-2 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin" /> Getting live rates…
              </p>
            ) : rates.length === 0 ? (
              <p className="text-sm text-ink-muted">
                No rates returned for this address. Double-check it above, or{" "}
                <button
                  className="font-medium text-brand-700 hover:underline"
                  onClick={() => {
                    setEditingAddress(true);
                    setAddressConfirmed(false);
                  }}
                >
                  edit the address
                </button>
                .
              </p>
            ) : (
              <div className="space-y-2">
                {rates.map((rate, i) => {
                  const active = rateIdx === i;
                  return (
                    <button
                      key={rate.rateId ?? `${rate.carrier}-${rate.service}`}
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
        )}

        {/* Payment method type — details entered securely on Stripe */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 font-semibold text-ink">Payment method</h2>
          <div className="space-y-2">
            {(
              [
                { key: "ach", label: "Bank account (ACH)", hint: "No processing fee · recommended", icon: Landmark },
                { key: "card", label: "Credit card", hint: "+3% processing fee", icon: CreditCard },
              ] as const
            ).map((m) => {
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
                    <span className="block text-sm font-medium text-ink">{m.label}</span>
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
          <p className="mt-3 flex items-start gap-2 text-xs text-ink-subtle">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
            You&apos;ll enter your {method === "card" ? "card" : "bank"} details securely on
            Stripe&apos;s checkout page. An official invoice is generated for every order.
          </p>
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
              const canSubscribe =
                product.category === "labels" || product.category === "ribbons";
              const subscribed = subscribeIds.has(item.productId);
              return (
                <li key={item.productId} className="space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-ink-muted">
                      {product.name} × {item.qty}
                    </span>
                    <span className="font-medium text-ink">
                      {formatMoney(product.priceCents * item.qty)}
                    </span>
                  </div>
                  {canSubscribe && (
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-subtle">
                      <input
                        type="checkbox"
                        checked={subscribed}
                        onChange={() => toggleSubscribe(item.productId)}
                        className="h-3.5 w-3.5 accent-brand-600"
                      />
                      Auto-ship this on a subscription
                    </label>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Subscription cadence + the "one cycle now, change later" explainer */}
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
                To keep checkout simple, all items you subscribe to now share this one
                billing cycle. After you order, you can change the cycle for any single
                item — or cancel it — under{" "}
                <span className="font-medium">My Account → Subscriptions</span>.
              </p>
            </div>
          )}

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
                {addressConfirmed && shippingCents
                  ? formatMoney(shippingCents)
                  : "—"}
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
          <Button size="lg" className="mt-5 w-full" onClick={pay} disabled={!canPay}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Redirecting…
              </>
            ) : !addressConfirmed ? (
              <>Add a shipping address</>
            ) : anySubscribed ? (
              <>Subscribe &amp; pay {formatMoney(totalCents)}</>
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

/* ── Address form ──────────────────────────────────────────────────────────── */

function AddressForm({
  address,
  onChange,
}: {
  address: Address;
  onChange: (a: Address) => void;
}) {
  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...address, [k]: e.target.value });
  const field =
    "h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100";
  return (
    <div className="grid grid-cols-2 gap-3">
      <input className={cn(field, "col-span-2")} placeholder="Full name" value={address.name} onChange={set("name")} />
      <input className={cn(field, "col-span-2")} placeholder="Street address" value={address.street1} onChange={set("street1")} />
      <input className={cn(field, "col-span-2")} placeholder="Apt, suite, etc. (optional)" value={address.street2} onChange={set("street2")} />
      <input className={field} placeholder="City" value={address.city} onChange={set("city")} />
      <input className={field} placeholder="State" value={address.state} onChange={set("state")} />
      <input className={field} placeholder="ZIP / postal code" value={address.postalCode} onChange={set("postalCode")} />
      <input className={field} placeholder="Country" value={address.country} onChange={set("country")} />
    </div>
  );
}
