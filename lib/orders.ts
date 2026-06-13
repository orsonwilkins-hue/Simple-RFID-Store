"use client";

import { useEffect, useState } from "react";
import type { PaymentMethod } from "./providers/types";

/**
 * Prototype order store (browser localStorage).
 *
 * Stands in for the real server-side Order table (Postgres) and the push into
 * the existing fulfillment dashboard. It lets a placed order immediately show up
 * in "My Account" and in the Ops "Orders (preview)" queue so the end-to-end flow
 * is visible without a backend. Replaced by Prisma/Postgres + real intake later.
 */

export type OrderStatus =
  | "Pending acceptance"
  | "Accepted"
  | "Picked"
  | "Packed"
  | "Label created"
  | "Fulfilled";

export const STATUS_FLOW: OrderStatus[] = [
  "Pending acceptance",
  "Accepted",
  "Picked",
  "Packed",
  "Label created",
  "Fulfilled",
];

export interface StoredOrderLine {
  productId: string;
  qty: number;
}

export interface StoredOrder {
  id: string;
  date: string;
  company: string;
  source: "store" | "quote-tool";
  lines: StoredOrderLine[];
  totalCents: number;
  method: PaymentMethod;
  status: OrderStatus;
  tracking?: string;
}

const KEY = "srfid-orders-v1";
const EVENT = "srfid-orders-changed";

/** A couple of seeded orders so the Ops queue isn't empty on first load. */
const SEED: StoredOrder[] = [
  {
    id: "SR-10455",
    date: "2026-06-12",
    company: "Harbor Point Outfitters",
    source: "quote-tool",
    lines: [
      { productId: "lbl-2x1-rfid", qty: 8 },
      { productId: "rbn-wax-resin", qty: 2 },
    ],
    totalCents: 8 * 8900 + 2 * 3400 + 1250,
    method: "ach",
    status: "Pending acceptance",
  },
  {
    id: "SR-10456",
    date: "2026-06-12",
    company: "Northgate Hardware Co.",
    source: "store",
    lines: [{ productId: "lbl-4x2-rfid", qty: 4 }],
    totalCents: 4 * 11900 + 1250,
    method: "card",
    status: "Accepted",
  },
];

function read(): StoredOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as StoredOrder[];
  } catch {
    /* ignore */
  }
  localStorage.setItem(KEY, JSON.stringify(SEED));
  return SEED;
}

function write(orders: StoredOrder[]) {
  localStorage.setItem(KEY, JSON.stringify(orders));
  window.dispatchEvent(new Event(EVENT));
}

export function addOrder(input: {
  lines: StoredOrderLine[];
  totalCents: number;
  method: PaymentMethod;
  company: string;
}): StoredOrder {
  const order: StoredOrder = {
    id: "SR-" + Math.floor(10000 + Math.random() * 89999),
    date: new Date().toISOString().slice(0, 10),
    company: input.company,
    source: "store",
    lines: input.lines,
    totalCents: input.totalCents,
    method: input.method,
    status: "Pending acceptance",
  };
  write([order, ...read()]);
  return order;
}

export function advanceStatus(id: string) {
  write(
    read().map((o) => {
      if (o.id !== id) return o;
      const idx = STATUS_FLOW.indexOf(o.status);
      const next = STATUS_FLOW[Math.min(idx + 1, STATUS_FLOW.length - 1)];
      const tracking =
        next === "Label created" && !o.tracking
          ? "1Z999AA1" + Math.floor(1000000000 + Math.random() * 8999999999)
          : o.tracking;
      return { ...o, status: next, tracking };
    }),
  );
}

/** React hook returning live orders from the store. */
export function useOrders() {
  const [orders, setOrders] = useState<StoredOrder[]>([]);
  useEffect(() => {
    const refresh = () => setOrders(read());
    refresh();
    window.addEventListener(EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);
  return orders;
}
