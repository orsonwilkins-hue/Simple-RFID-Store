import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getCatalogProduct } from "@/lib/catalog";
import { ProductDetail } from "@/components/product-detail";

// Catalog is Stripe-backed (dynamic); render on demand rather than prebuilding.
export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: { id: string };
}) {
  const product = await getCatalogProduct(params.id);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/products"
        className="inline-flex items-center gap-1 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ChevronLeft className="h-4 w-4" /> Back to shop
      </Link>
      <ProductDetail product={product} />
    </div>
  );
}
