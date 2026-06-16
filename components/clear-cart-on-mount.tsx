"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart-context";

/** Clears the cart once an order is confirmed (e.g. returning from Stripe). */
export function ClearCartOnMount() {
  const { clear, hydrated } = useCart();
  useEffect(() => {
    // Wait for hydration so the just-loaded cart doesn't overwrite the clear.
    if (hydrated) clear();
  }, [hydrated, clear]);
  return null;
}
