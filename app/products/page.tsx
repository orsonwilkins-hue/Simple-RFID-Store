"use client";

import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { CATEGORY_LABELS, type ProductCategory } from "@/lib/sample-data";
import { useCatalog } from "@/lib/catalog-context";
import { ProductCard } from "@/components/product-card";
import { Bundles } from "@/components/bundles";
import { cn } from "@/lib/utils";

type Filter = "all" | ProductCategory;

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "labels", label: CATEGORY_LABELS.labels },
  { key: "ribbons", label: CATEGORY_LABELS.ribbons },
  { key: "hardware", label: CATEGORY_LABELS.hardware },
];

export default function ProductsPage() {
  const { products: all, loading } = useCatalog();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const products = all.filter((p) => {
    const matchesCategory = filter === "all" || p.category === filter;
    const matchesQuery =
      query.trim() === "" ||
      `${p.name} ${p.blurb}`.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="space-y-8">
      <Bundles />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-ink">Shop</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products…"
            className="h-10 w-64 rounded-lg border border-slate-300 pl-9 pr-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
              filter === f.key
                ? "bg-brand-600 text-white"
                : "bg-white text-ink-muted hover:bg-slate-100",
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="flex items-center justify-center gap-2 py-12 text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading products…
        </p>
      ) : products.length === 0 ? (
        <p className="py-12 text-center text-ink-muted">
          No products match your search.
        </p>
      ) : (
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
