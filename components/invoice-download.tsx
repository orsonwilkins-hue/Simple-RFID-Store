"use client";

import { useEffect, useState } from "react";
import { Download, Loader2 } from "lucide-react";

/**
 * Shows a "Download invoice" button on the order-success page once Stripe has
 * finalized the official invoice for this session. Polls briefly because the
 * invoice can take a couple seconds to finalize after payment.
 */
export function InvoiceDownload({ sessionId }: { sessionId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [pdf, setPdf] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "pending">("loading");

  useEffect(() => {
    let cancelled = false;
    let tries = 0;
    async function check() {
      try {
        const res = await fetch(`/api/order/invoice?session_id=${encodeURIComponent(sessionId)}`);
        const data = await res.json();
        if (cancelled) return;
        if (data.ready && data.invoiceUrl) {
          setUrl(data.invoiceUrl);
          setPdf(data.invoicePdfUrl ?? null);
          setState("ready");
          return;
        }
      } catch {
        /* ignore, retry */
      }
      tries += 1;
      if (tries < 6 && !cancelled) {
        setTimeout(check, 2000); // invoice can lag payment by a few seconds
      } else if (!cancelled) {
        setState("pending");
      }
    }
    check();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (state === "loading") {
    return (
      <p className="mt-4 flex items-center justify-center gap-2 text-sm text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Preparing your invoice…
      </p>
    );
  }

  if (state === "pending") {
    return (
      <p className="mt-4 text-sm text-ink-muted">
        Your official invoice is being generated and will be emailed to you shortly.
      </p>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
      <a
        href={url ?? "#"}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        <Download className="h-4 w-4" /> View / download invoice
      </a>
      {pdf && (
        <a
          href={pdf}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          Direct PDF
        </a>
      )}
    </div>
  );
}
