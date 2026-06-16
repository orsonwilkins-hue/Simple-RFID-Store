"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Product, ProductCategory } from "./sample-data";

/**
 * Client-side live catalog. Fetches the Stripe-sourced catalog from /api/catalog
 * once and shares it across the app, replacing the old static sample PRODUCTS.
 * getProduct returns undefined while loading or for unknown ids (callers already
 * guard for that).
 */
interface CatalogValue {
  products: Product[];
  loading: boolean;
  error: string | null;
  getProduct: (id: string) => Product | undefined;
}

const CatalogContext = createContext<CatalogValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalog")
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data.error) setError(data.error);
        setProducts(Array.isArray(data.products) ? data.products : []);
      })
      .catch((e) => !cancelled && setError(String(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const byId = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const value: CatalogValue = {
    products,
    loading,
    error,
    getProduct: (id: string) => byId.get(id),
  };

  return (
    <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error("useCatalog must be used within a CatalogProvider");
  return ctx;
}

export function useCatalogCategory(category: ProductCategory): Product[] {
  const { products } = useCatalog();
  return products.filter((p) => p.category === category);
}
