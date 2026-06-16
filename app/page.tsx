import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { SAMPLE_USER } from "@/lib/sample-data";
import { getCatalog } from "@/lib/catalog";
import { QuickReorder } from "@/components/quick-reorder";
import { RunningLow } from "@/components/running-low";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const catalog = await getCatalog();
  // "Popular" = a few consumables to feature on the landing page.
  const popular = catalog
    .filter((p) => p.category === "labels" || p.category === "ribbons")
    .slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="overflow-hidden rounded-2xl bg-brand-700 px-6 py-10 text-white sm:px-10">
        <p className="text-sm text-brand-100">
          Welcome back, {SAMPLE_USER.name} · {SAMPLE_USER.company}
        </p>
        <h1 className="mt-2 max-w-2xl text-3xl font-bold sm:text-4xl">
          Reorder labels & ribbons in seconds.
        </h1>
        <p className="mt-3 max-w-xl text-brand-100">
          Everything for {SAMPLE_USER.location}. Set up a subscription and never
          run out of media again.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/products">
            <Button size="lg" variant="secondary">
              Shop all products <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/help-me-choose">
            <Button
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10"
            >
              <Sparkles className="h-4 w-4" /> Help me choose
            </Button>
          </Link>
        </div>
      </section>

      <RunningLow />

      <QuickReorder />

      {/* Popular */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink">Popular consumables</h2>
          <Link
            href="/products"
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            View all
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popular.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
