"use client";

import { useEffect } from "react";
import { Package, ArrowRight, Truck } from "lucide-react";
import {
  useOrders,
  advanceStatus,
  ensureSeeded,
  STATUS_FLOW,
  type OrderStatus,
} from "@/lib/orders";
import { useCatalog } from "@/lib/catalog-context";
import { formatMoney, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OwnerMetrics } from "@/components/owner-metrics";

const NEXT_ACTION: Partial<Record<OrderStatus, string>> = {
  "Pending acceptance": "Accept",
  Accepted: "Pick",
  Picked: "Pack",
  Packed: "Create label",
  "Label created": "Fulfill",
};

function statusTone(status: OrderStatus) {
  if (status === "Fulfilled") return "green" as const;
  if (status === "Pending acceptance") return "amber" as const;
  return "brand" as const;
}

export default function OwnerPage() {
  const { products, getProduct } = useCatalog();
  const orders = useOrders();
  useEffect(() => {
    ensureSeeded(products);
  }, [products]);
  const active = orders.filter((o) => o.status !== "Fulfilled");
  const done = orders.filter((o) => o.status === "Fulfilled");

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-slate-900 p-5 text-white">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          <h1 className="text-lg font-semibold">Orders — Ops preview</h1>
        </div>
        <p className="mt-1 text-sm text-slate-300">
          A stand-in for your existing fulfillment dashboard. In production, store
          AND quote-tool orders flow into your current dashboard — this shows what
          that unified queue looks like. Advance an order to walk the pipeline.
        </p>
        <div className="mt-3 flex flex-wrap gap-1 text-xs text-slate-400">
          {STATUS_FLOW.map((s, i) => (
            <span key={s} className="flex items-center gap-1">
              {s}
              {i < STATUS_FLOW.length - 1 && <ArrowRight className="h-3 w-3" />}
            </span>
          ))}
        </div>
      </div>

      <OwnerMetrics orders={orders} />

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-subtle">
          Active ({active.length})
        </h2>
        <div className="space-y-3">
          {active.length === 0 && (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-ink-muted">
              No active orders. Place an order in the store to see it appear here.
            </p>
          )}
          {active.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-ink">{order.id}</span>
                    <Badge tone={statusTone(order.status)}>{order.status}</Badge>
                    <Badge tone="neutral">
                      {order.source === "store" ? "Store" : "Quote tool"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-ink-muted">
                    {order.company} · {order.date} ·{" "}
                    {order.method.toUpperCase()}
                  </p>
                  <ul className="mt-2 text-sm text-ink-muted">
                    {order.lines.map((l) => (
                      <li key={l.productId}>
                        {getProduct(l.productId)?.name ?? l.productId} × {l.qty}
                      </li>
                    ))}
                  </ul>
                  {order.tracking && (
                    <p className="mt-2 inline-flex items-center gap-1 text-sm text-emerald-700">
                      <Truck className="h-4 w-4" /> {order.tracking}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="font-semibold text-ink">
                    {formatMoney(order.totalCents)}
                  </p>
                  {NEXT_ACTION[order.status] && (
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={() => advanceStatus(order.id)}
                    >
                      {NEXT_ACTION[order.status]}{" "}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {done.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-subtle">
            Fulfilled ({done.length})
          </h2>
          <div className="space-y-2">
            {done.map((order) => (
              <div
                key={order.id}
                className={cn(
                  "flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm",
                )}
              >
                <span className="font-medium text-ink">{order.id}</span>
                <span className="text-ink-muted">{order.company}</span>
                <Badge tone="green">Fulfilled</Badge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
