import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { getCatalog } from "@/lib/catalog";
import { getSimpleRfidProvider } from "@/lib/providers";
import { QuickReorder } from "@/components/quick-reorder";
import { RunningLow } from "@/components/running-low";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [catalog, locations] = await Promise.all([
    getCatalog(),
    getSimpleRfidProvider().getLocations(),
  ]);
  // "Popular" = a few consumables to feature on the landing page.
  const popular = catalog
    .filter((p) => p.category === "labels" || p.category === "ribbons")
    .slice(0, 6);
  // Greet by the real SimpleRFID account (primary location) when connected.
  const primaryLocation = locations[0]?.name ?? "your shop";

  return (
    <div className="space-y-8">
      {/* Hero — dark navy with drifting brand orbs */}
      <section className="relative overflow-hidden rounded-3xl bg-navy px-6 py-14 text-white sm:px-12 sm:py-16">
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="orb animate-orb-1 -left-24 -top-32 h-[440px] w-[440px] opacity-25"
            style={{ background: "radial-gradient(circle,#0097f4 0%,transparent 70%)" }}
          />
          <div
            className="orb animate-orb-2 -bottom-28 right-0 h-[360px] w-[360px] opacity-[0.14]"
            style={{ background: "radial-gradient(circle,#89da63 0%,transparent 70%)" }}
          />
          <div
            className="orb animate-orb-3 right-16 top-8 h-[380px] w-[380px] opacity-[0.12]"
            style={{ background: "radial-gradient(circle,#3858a6 0%,transparent 70%)" }}
          />
        </div>

        <div className="relative animate-fade-up">
          <p className="text-sm font-medium text-blue-light/80">
            Welcome back · {primaryLocation}
          </p>
          <h1 className="mt-3 max-w-2xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
            Your labels and ribbons, reordered in{" "}
            <span className="text-green">seconds</span>.
          </h1>
          <p className="mt-4 max-w-xl text-base text-white/70">
            Everything {primaryLocation} runs on — one click from your last
            order. Subscribe to your consumables and never run out mid-shift.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/products">
              <Button size="lg">
                Shop all products <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/help-me-choose">
              <Button
                size="lg"
                variant="ghost"
                className="border border-white/20 text-white hover:bg-white/10"
              >
                <Sparkles className="h-4 w-4" /> Help me choose
              </Button>
            </Link>
          </div>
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
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {popular.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
