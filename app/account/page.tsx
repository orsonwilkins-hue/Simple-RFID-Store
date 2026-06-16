"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  Repeat,
  FileText,
  Users,
  Download,
  Phone,
  Repeat as RepeatIcon,
} from "lucide-react";
import { useEffect } from "react";
import { SAMPLE_USER, SAAS_PLAN } from "@/lib/sample-data";
import { useCatalog } from "@/lib/catalog-context";
import { deriveUsualOrders } from "@/lib/demo";
import { formatMoney, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { useOrders } from "@/lib/orders";
import {
  useSubscriptions,
  toggleAutoRenew,
  cancelSubscription,
  ensureSeeded as ensureSubsSeeded,
} from "@/lib/subscriptions";

type Tab = "orders" | "subscriptions" | "invoices" | "team";

const TABS: { key: Tab; label: string; icon: typeof Package }[] = [
  { key: "orders", label: "Orders", icon: Package },
  { key: "subscriptions", label: "Subscriptions", icon: Repeat },
  { key: "invoices", label: "Invoices", icon: FileText },
  { key: "team", label: "Team", icon: Users },
];

export default function AccountPage() {
  const [tab, setTab] = useState<Tab>("orders");

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h1 className="text-2xl font-bold text-ink">My Account</h1>
        <p className="mt-1 text-ink-muted">
          {SAMPLE_USER.name} · {SAMPLE_USER.company} · {SAMPLE_USER.role}
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                tab === t.key
                  ? "bg-brand-600 text-white"
                  : "bg-white text-ink-muted hover:bg-slate-100",
              )}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "orders" && <OrdersTab />}
      {tab === "subscriptions" && <SubscriptionsTab />}
      {tab === "invoices" && <InvoicesTab />}
      {tab === "team" && <TeamTab />}
    </div>
  );
}

function OrdersTab() {
  const { add } = useCart();
  const { products, getProduct } = useCatalog();
  const router = useRouter();
  const placed = useOrders().filter((o) => o.source === "store");
  const pastOrders = deriveUsualOrders(products);

  function reorder(orderId: string) {
    const order = pastOrders.find((o) => o.id === orderId);
    if (!order) return;
    for (const line of order.lines) add(line.productId, line.qty);
    router.push("/cart");
  }

  return (
    <div className="space-y-4">
      {placed.length > 0 && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
          <h3 className="mb-2 text-sm font-semibold text-brand-800">
            Recent orders (this session)
          </h3>
          <ul className="space-y-2">
            {placed.map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-sm"
              >
                <span className="font-medium text-ink">{o.id}</span>
                <span className="text-ink-muted">{formatMoney(o.totalCents)}</span>
                <Badge tone={o.status === "Fulfilled" ? "green" : "amber"}>
                  {o.status}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      )}
      {pastOrders.map((order) => (
        <div
          key={order.id}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-semibold text-ink">{order.id}</span>
              <span className="ml-2 text-sm text-ink-subtle">{order.date}</span>
            </div>
            <Badge tone={order.status === "Fulfilled" ? "green" : "amber"}>
              {order.status}
            </Badge>
          </div>
          <ul className="mt-3 space-y-1 text-sm text-ink-muted">
            {order.lines.map((line) => {
              const product = getProduct(line.productId);
              return (
                <li key={line.productId}>
                  {product?.name} × {line.qty}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium text-ink">
              {formatMoney(order.totalCents)}
            </span>
            <div className="flex gap-2">
              {order.tracking && (
                <Button variant="ghost" size="sm">
                  Track: {order.tracking.slice(-6)}
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={() => reorder(order.id)}>
                <RepeatIcon className="h-4 w-4" /> Reorder
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function SubscriptionsTab() {
  const { products, getProduct } = useCatalog();
  const subs = useSubscriptions();
  useEffect(() => {
    ensureSubsSeeded(products);
  }, [products]);

  function cancelConsumable(id: string) {
    if (
      confirm(
        "Cancel this consumable subscription? Future auto-ships will stop. You can resubscribe anytime.",
      )
    ) {
      cancelSubscription(id);
    }
  }

  return (
    <div className="space-y-4">
      {subs.map((sub) => {
        const isSaas = sub.type === "saas";
        const name = isSaas
          ? SAAS_PLAN.name
          : getProduct(sub.productId)?.name ?? sub.productId;
        const priceCents = isSaas
          ? SAAS_PLAN.priceCents
          : (getProduct(sub.productId)?.priceCents ?? 0) * sub.qty;
        return (
          <div
            key={sub.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink">{name}</span>
                  <Badge tone={isSaas ? "brand" : "green"}>
                    {isSaas ? "Software" : "Consumable"}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-ink-muted">
                  {isSaas ? "" : `Qty ${sub.qty} · `}
                  {formatMoney(priceCents)} / {sub.interval} · next bill{" "}
                  {sub.nextBilling}
                </p>
              </div>
              <div className="text-right">
                {/* Auto-renew toggle */}
                <label className="flex items-center justify-end gap-2 text-sm">
                  <span className="text-ink-muted">Auto-renew</span>
                  <button
                    onClick={() => toggleAutoRenew(sub.id)}
                    className={cn(
                      "relative h-6 w-11 rounded-full transition-colors",
                      sub.autoRenew ? "bg-brand-600" : "bg-slate-300",
                    )}
                    role="switch"
                    aria-checked={sub.autoRenew}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform",
                        sub.autoRenew ? "left-[1.375rem]" : "left-0.5",
                      )}
                    />
                  </button>
                </label>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              {isSaas ? (
                <div className="flex items-center gap-2 text-sm text-ink-muted">
                  <Phone className="h-4 w-4" />
                  To cancel a software subscription, please{" "}
                  <a
                    href="tel:+18005550100"
                    className="font-medium text-brand-700 hover:underline"
                  >
                    contact our team
                  </a>
                  .
                </div>
              ) : (
                <button
                  onClick={() => cancelConsumable(sub.id)}
                  className="text-sm font-medium text-red-600 hover:underline"
                >
                  Cancel subscription
                </button>
              )}
            </div>
          </div>
        );
      })}
      <p className="text-xs text-ink-subtle">
        Consumable subscriptions can be paused or cancelled here. Software /
        location subscriptions require a quick call so we can help with your
        account.
      </p>
    </div>
  );
}

function InvoicesTab() {
  const { products } = useCatalog();
  const pastOrders = deriveUsualOrders(products);
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-card">
      <table className="w-full min-w-[28rem] text-sm">
        <thead className="bg-slate-50 text-left text-ink-muted">
          <tr>
            <th className="px-5 py-3 font-medium">Invoice</th>
            <th className="px-5 py-3 font-medium">Date</th>
            <th className="px-5 py-3 font-medium">Amount</th>
            <th className="px-5 py-3 font-medium text-right">Receipt</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {pastOrders.map((order) => (
            <tr key={order.id}>
              <td className="px-5 py-3 font-medium text-ink">
                INV-{order.id.replace("SR-", "")}
              </td>
              <td className="px-5 py-3 text-ink-muted">{order.date}</td>
              <td className="px-5 py-3 text-ink">{formatMoney(order.totalCents)}</td>
              <td className="px-5 py-3 text-right">
                <button className="inline-flex items-center gap-1 text-brand-700 hover:underline">
                  <Download className="h-4 w-4" /> PDF
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="px-5 py-3 text-xs text-ink-subtle">
        Tax-compliant invoices come from QuickBooks in Phase 3 — these are sample
        rows.
      </p>
    </div>
  );
}

function TeamTab() {
  const members = [
    { name: SAMPLE_USER.name, email: SAMPLE_USER.email, role: "Admin" },
    { name: "Priya Shah", email: "priya@northgate-hardware.example", role: "Buyer" },
    { name: "Marcus Webb", email: "marcus@northgate-hardware.example", role: "Technician" },
  ];
  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-ink-muted">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Role</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {members.map((m) => (
              <tr key={m.email}>
                <td className="px-5 py-3 font-medium text-ink">{m.name}</td>
                <td className="px-5 py-3 text-ink-muted">{m.email}</td>
                <td className="px-5 py-3">
                  <Badge tone={m.role === "Admin" ? "brand" : "neutral"}>
                    {m.role}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button variant="outline">Invite teammate</Button>
      <p className="text-xs text-ink-subtle">
        Roles (admin / buyer / technician) map to permissions: submit, approve,
        purchase. Wired to real accounts in Phase 3.
      </p>
    </div>
  );
}
