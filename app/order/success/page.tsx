import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ClearCartOnMount } from "@/components/clear-cart-on-mount";
import { InvoiceDownload } from "@/components/invoice-download";

export default function OrderSuccessPage({
  searchParams,
}: {
  searchParams: { mock?: string; session_id?: string; method?: string; sub?: string };
}) {
  const isMock = searchParams.mock === "1";
  const isSubscription = searchParams.sub === "1";

  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <ClearCartOnMount />
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
        <CheckCircle2 className="h-8 w-8 text-emerald-600" />
      </div>
      <h1 className="text-2xl font-bold text-ink">
        {isSubscription ? "Subscription started 🎉" : "Order received 🎉"}
      </h1>
      <p className="mt-2 text-ink-muted">
        {isSubscription
          ? "Your auto-ship is set up. Stripe will bill it automatically each cycle — manage or cancel it anytime under My Account → Subscriptions."
          : "Thanks! Your order is in. You'll get a confirmation email, and once our team packs it you'll receive tracking."}
      </p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-left text-sm">
        <div className="flex justify-between py-1">
          <span className="text-ink-muted">Reference</span>
          <span className="font-medium text-ink">
            {searchParams.session_id
              ? searchParams.session_id.slice(0, 18) + "…"
              : "SR-PROTO-" + Math.floor(Math.random() * 9000 + 1000)}
          </span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-ink-muted">Payment</span>
          <span className="font-medium text-ink">
            {isMock ? "Mock (no Stripe key set)" : "Stripe test mode"}
          </span>
        </div>
      </div>

      {!isMock && searchParams.session_id && (
        <InvoiceDownload sessionId={searchParams.session_id} />
      )}

      <p className="mt-4 text-xs text-ink-subtle">
        A copy of your official invoice is also emailed to you for your records.
      </p>

      <div className="mt-6 flex justify-center gap-3">
        <Link href="/account">
          <Button variant="outline">View my orders</Button>
        </Link>
        <Link href="/">
          <Button>Back to store</Button>
        </Link>
      </div>
    </div>
  );
}
