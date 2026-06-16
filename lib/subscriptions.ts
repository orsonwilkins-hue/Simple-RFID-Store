"use client";

import { useEffect, useState } from "react";
import { SAAS_PLAN, type Subscription, type Product } from "./sample-data";

/**
 * Prototype subscriptions store (browser localStorage).
 *
 * Stands in for Stripe subscriptions + the Postgres Subscription table. Lets a
 * "Subscribe" action on a product create a real-looking recurring item that then
 * appears in My Account, where it can be toggled (auto-renew) or — for
 * consumables only — cancelled. Software/location subs are call-to-cancel.
 */

const KEY = "srfid-subscriptions-v1";
const EVENT = "srfid-subscriptions-changed";

function read(): Subscription[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Subscription[];
  } catch {
    /* ignore */
  }
  return [];
}

function write(subs: Subscription[]) {
  localStorage.setItem(KEY, JSON.stringify(subs));
  window.dispatchEvent(new Event(EVENT));
}

let _seeded = false;

/**
 * Seed demo subscriptions from REAL catalog consumables (plus one SaaS plan) so
 * the Subscriptions tab isn't empty on first load. No-op once subs exist or once
 * seeded this session.
 */
export function ensureSeeded(products: Product[]) {
  if (_seeded || products.length === 0) return;
  if (read().length > 0) {
    _seeded = true;
    return;
  }
  const consumables = products.filter(
    (p) => p.category === "labels" || p.category === "ribbons",
  );
  if (consumables.length === 0) return;
  const seed: Subscription[] = [
    {
      id: "sub-cons-1",
      productId: consumables[0].id,
      qty: 6,
      interval: "monthly",
      nextBilling: "2026-07-01",
      type: "consumable",
      autoRenew: true,
    },
    {
      id: "sub-saas-1",
      productId: SAAS_PLAN.id,
      qty: 1,
      interval: "monthly",
      nextBilling: "2026-07-01",
      type: "saas",
      autoRenew: true,
    },
  ];
  _seeded = true;
  write(seed);
}

function nextMonthDate(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

export function addConsumableSubscription(productId: string, qty: number) {
  const subs = read();
  // If one already exists for this product, just bump the quantity.
  const existing = subs.find(
    (s) => s.type === "consumable" && s.productId === productId,
  );
  if (existing) {
    write(
      subs.map((s) =>
        s.id === existing.id ? { ...s, qty: s.qty + qty, autoRenew: true } : s,
      ),
    );
    return;
  }
  const sub: Subscription = {
    id: "sub-" + Math.random().toString(36).slice(2, 9),
    productId,
    qty,
    interval: "monthly",
    nextBilling: nextMonthDate(),
    type: "consumable",
    autoRenew: true,
  };
  write([...subs, sub]);
}

export function toggleAutoRenew(id: string) {
  write(read().map((s) => (s.id === id ? { ...s, autoRenew: !s.autoRenew } : s)));
}

/** Cancel — only permitted for consumable subscriptions. */
export function cancelSubscription(id: string) {
  write(read().filter((s) => !(s.id === id && s.type === "consumable")));
}

export function useSubscriptions() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  useEffect(() => {
    const refresh = () => setSubs(read());
    refresh();
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return subs;
}
