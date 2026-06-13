"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart-context";

/** Clears the cart once an order is confirmed (e.g. returning from Stripe). */
export function ClearCartOnMount() {
  const { clear } = useCart();
  useEffect(() => {
    clear();
  }, [clear]);
  return null;
}
