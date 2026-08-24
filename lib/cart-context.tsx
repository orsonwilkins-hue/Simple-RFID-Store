"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useCatalog } from "./catalog-context";

export interface CartItem {
  productId: string;
  qty: number;
  /** Customer chose to put this item on auto-ship (consumables only). */
  subscribe?: boolean;
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotalCents: number;
  /** True once the cart has loaded from localStorage (avoids clear/hydrate races). */
  hydrated: boolean;
  /** Shared billing cadence for all subscribed items (a Stripe constraint). */
  cadence: string;
  setCadence: (c: string) => void;
  add: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  toggleSubscribe: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "srfid-cart-v1";
const CADENCE_KEY = "srfid-cart-cadence-v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { getProduct } = useCatalog();
  const [items, setItems] = useState<CartItem[]>([]);
  const [cadence, setCadence] = useState("monthly");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
      const cad = localStorage.getItem(CADENCE_KEY);
      if (cad) setCadence(cad);
    } catch {
      /* ignore */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(CADENCE_KEY, cadence);
  }, [cadence, hydrated]);

  const add = useCallback((productId: string, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, qty: i.qty + qty } : i,
        );
      }
      return [...prev, { productId, qty }];
    });
  }, []);

  const setQty = useCallback((productId: string, qty: number) => {
    setItems((prev) =>
      qty <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) => (i.productId === productId ? { ...i, qty } : i)),
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const toggleSubscribe = useCallback((productId: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, subscribe: !i.subscribe } : i,
      ),
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const { count, subtotalCents } = useMemo(() => {
    let count = 0;
    let subtotalCents = 0;
    for (const item of items) {
      const product = getProduct(item.productId);
      if (!product) continue;
      count += item.qty;
      subtotalCents += product.priceCents * item.qty;
    }
    return { count, subtotalCents };
  }, [items, getProduct]);

  const value: CartContextValue = {
    items,
    count,
    subtotalCents,
    hydrated,
    cadence,
    setCadence,
    add,
    setQty,
    remove,
    toggleSubscribe,
    clear,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
