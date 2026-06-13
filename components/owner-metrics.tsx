"use client";

import { Package, Clock, DollarSign, TrendingUp } from "lucide-react";
import type { StoredOrder } from "@/lib/orders";
import { formatMoney } from "@/lib/utils";

/** At-a-glance Ops metrics derived from the current order set. */
export function OwnerMetrics({ orders }: { orders: StoredOrder[] }) {
  const total = orders.length;
  const pending = orders.filter((o) => o.status === "Pending acceptance").length;
  const fulfilled = orders.filter((o) => o.status === "Fulfilled").length;
  const revenueCents = orders.reduce((sum, o) => sum + o.totalCents, 0);
  const avgCents = total > 0 ? Math.round(revenueCents / total) : 0;

  const cards = [
    { label: "Orders", value: String(total), icon: Package },
    { label: "Pending acceptance", value: String(pending), icon: Clock },
    { label: "Total value", value: formatMoney(revenueCents), icon: DollarSign },
    { label: "Avg order", value: formatMoney(avgCents), icon: TrendingUp },
  ];

  // Status distribution for a simple bar.
  const byStatus = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.status] = (acc[o.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-card"
            >
              <div className="flex items-center gap-2 text-ink-subtle">
                <Icon className="h-4 w-4" />
                <span className="text-xs font-medium">{c.label}</span>
              </div>
              <p className="mt-1 text-xl font-bold text-ink">{c.value}</p>
            </div>
          );
        })}
      </div>

      {total > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <p className="mb-2 text-xs font-medium text-ink-subtle">
            Pipeline distribution
          </p>
          <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
            {Object.entries(byStatus).map(([status, count], i) => {
              const colors = [
                "bg-amber-400",
                "bg-brand-400",
                "bg-brand-500",
                "bg-brand-600",
                "bg-brand-700",
                "bg-emerald-500",
              ];
              return (
                <div
                  key={status}
                  className={colors[i % colors.length]}
                  style={{ width: `${(count / total) * 100}%` }}
                  title={`${status}: ${count}`}
                />
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
            {Object.entries(byStatus).map(([status, count]) => (
              <span key={status}>
                {status}: <span className="font-medium text-ink">{count}</span>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
