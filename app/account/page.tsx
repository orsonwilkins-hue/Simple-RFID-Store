"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Package,
  Repeat,
  FileText,
  Users,
  MapPin,
  Printer,
  AlertTriangle,
  CheckCircle2,
  Repeat as RepeatIcon,
} from "lucide-react";
import { useEffect } from "react";
import { useCatalog } from "@/lib/catalog-context";
import { deriveUsualOrders } from "@/lib/demo";
import { formatMoney, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import { useOrders } from "@/lib/orders";
import { CADENCES } from "@/lib/subscription-cadences";

type Tab = "orders" | "equipment" | "subscriptions" | "invoices" | "team";

const TABS: { key: Tab; label: string; icon: typeof Package }[] = [
  { key: "orders", label: "Orders", icon: Package },
  { key: "equipment", label: "Locations & Equipment", icon: Printer },
  { key: "subscriptions", label: "Subscriptions", icon: Repeat },
  { key: "invoices", label: "Invoices", icon: FileText },
  { key: "team", label: "Team", icon: Users },
];

/* ── Live SimpleRFID account data (real locations + equipment) ─────────────── */

interface SimpleRfidLocation {
  id: number;
  name: string;
  type: string;
  vendorId: number;
  locationKey: string;
}
interface SimpleRfidPrinter {
  displayName: string;
  serialNumber: string;
  status: string;
  dpi: string;
  firmware: string;
  connectedBy: string;
  issueDescription: string | null;
}
interface AccountData {
  connected: boolean;
  vendorId: number | null;
  locations: SimpleRfidLocation[];
  printers: SimpleRfidPrinter[];
}

function useAccountData() {
  const [data, setData] = useState<AccountData | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    fetch("/api/account")
      .then((r) => r.json())
      .then((d: AccountData) => {
        if (alive) setData(d);
      })
      .catch(() => {
        if (alive) setData(null);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  return { data, loading };
}

export default function AccountPage() {
  const [tab, setTab] = useState<Tab>("orders");
  const { data, loading } = useAccountData();
  const { user, loading: authLoading, ssoEnabled } = useAuth();

  const connected = data?.connected ?? false;
  const primary = data?.locations?.[0];

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-ink">My Account</h1>
            <p className="mt-1 text-ink-muted">
              {loading
                ? "Loading your SimpleRFID account…"
                : connected
                  ? `SimpleRFID account #${data?.vendorId ?? "—"}${
                      primary ? ` · ${primary.name}` : ""
                    } · ${data?.locations.length ?? 0} location${
                      (data?.locations.length ?? 0) === 1 ? "" : "s"
                    }`
                  : "Sample account — connect SimpleRFID to see your real data"}
            </p>
          </div>
          <Badge tone={connected ? "green" : "amber"}>
            {connected ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" /> SimpleRFID connected
              </>
            ) : (
              "Not connected"
            )}
          </Badge>
        </div>

        {/* Signed-in identity + permissions (from SimpleRFID SSO) */}
        {!authLoading && ssoEnabled && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            {user ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                <span className="text-ink">
                  Signed in as <span className="font-semibold">{user.name}</span>
                  {user.email ? ` · ${user.email}` : ""}
                </span>
                {user.isAdmin ? (
                  <Badge tone="brand">Admin · full access</Badge>
                ) : user.permissions.length > 0 ? (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-ink-muted">Permissions:</span>
                    {user.permissions.map((p) => (
                      <Badge key={p} tone="green">
                        {p}
                      </Badge>
                    ))}
                  </span>
                ) : (
                  <Badge tone="amber">View-only (no store permissions assigned)</Badge>
                )}
              </div>
            ) : (
              <a
                href="/authentication/login"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Log in with SimpleRFID
              </a>
            )}
          </div>
        )}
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
      {tab === "equipment" && (
        <EquipmentTab data={data} loading={loading} />
      )}
      {tab === "subscriptions" && <SubscriptionsTab />}
      {tab === "invoices" && <InvoicesTab />}
      {tab === "team" && <TeamTab />}
    </div>
  );
}

function EquipmentTab({
  data,
  loading,
}: {
  data: AccountData | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-ink-muted shadow-card">
        Loading your locations and equipment…
      </div>
    );
  }

  const locations = data?.locations ?? [];
  const printers = data?.printers ?? [];
  const connected = data?.connected ?? false;

  return (
    <div className="space-y-6">
      {!connected && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Showing sample data. Set <code>SIMPLERFID_API_KEY</code> to display this
            account&apos;s real locations and equipment.
          </span>
        </div>
      )}

      {/* Locations */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <MapPin className="h-4 w-4 text-brand-600" /> Locations ({locations.length})
        </h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {locations.map((loc) => (
            <div
              key={loc.locationKey}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-ink">{loc.name}</span>
                <Badge tone={loc.type === "store" ? "brand" : "neutral"}>
                  {loc.type === "dc" ? "Warehouse" : "Store"}
                </Badge>
              </div>
              <p className="mt-1 font-mono text-xs text-ink-subtle">
                {loc.locationKey}
              </p>
            </div>
          ))}
          {locations.length === 0 && (
            <p className="text-sm text-ink-muted">No locations found.</p>
          )}
        </div>
      </section>

      {/* Equipment / printers */}
      <section>
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
          <Printer className="h-4 w-4 text-brand-600" /> Printers ({printers.length})
        </h3>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-card">
          <table className="w-full min-w-[36rem] text-sm">
            <thead className="bg-slate-50 text-left text-ink-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Printer</th>
                <th className="px-4 py-3 font-medium">Serial</th>
                <th className="px-4 py-3 font-medium">DPI</th>
                <th className="px-4 py-3 font-medium">Connection</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {printers.map((p) => {
                const online = p.status?.toLowerCase() === "online";
                return (
                  <tr key={p.serialNumber}>
                    <td className="px-4 py-3 font-medium text-ink">
                      {p.displayName}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                      {p.serialNumber}
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      {p.dpi?.replace("D", "") || "—"}
                    </td>
                    <td className="px-4 py-3 text-ink-muted">{p.connectedBy}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <Badge tone={online ? "green" : "neutral"}>
                          {p.status}
                        </Badge>
                        {p.issueDescription && (
                          <span className="inline-flex items-center gap-1 text-xs text-amber-700">
                            <AlertTriangle className="h-3 w-3" />
                            {p.issueDescription}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {printers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-4 text-ink-muted">
                    No printers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-ink-subtle">
          Live from SimpleRFID. Printers reporting an issue (e.g. out of paper) are
          flagged so you can reorder consumables before they run out.
        </p>
      </section>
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

  if (placed.length === 0 && pastOrders.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <Package className="mx-auto mb-3 h-8 w-8 text-slate-300" />
        <p className="font-medium text-ink">No orders yet</p>
        <p className="mt-1 text-sm text-ink-muted">
          Orders you place will appear here. Persistent order history arrives with
          your account database.
        </p>
        <Button className="mt-4" onClick={() => router.push("/products")}>
          Browse products
        </Button>
      </div>
    );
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

interface ApiSubscription {
  id: string;
  productName: string;
  unitAmountCents: number;
  qty: number;
  interval: string;
  intervalCount: number;
  currentPeriodEnd: number;
  status: string;
  cancelAtPeriodEnd: boolean;
}

function SubscriptionsTab() {
  const { ssoEnabled } = useAuth();
  const [subs, setSubs] = useState<ApiSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/subscriptions")
      .then((r) => r.json())
      .then((d) => {
        setSubs(d.subscriptions ?? []);
        setSignedIn(Boolean(d.signedIn));
      })
      .catch(() => setSubs([]))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  async function cancel(id: string) {
    if (
      !confirm(
        "Cancel this subscription? It stays active until the end of the current billing period, then stops.",
      )
    )
      return;
    const res = await fetch("/api/subscriptions/cancel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId: id }),
    });
    if (res.ok) load();
    else alert("Could not cancel — please try again.");
  }

  async function changeCadence(id: string, cadence: string) {
    const res = await fetch("/api/subscriptions/change-cadence", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subscriptionId: id, cadence }),
    });
    if (res.ok) load();
    else alert("Could not change the billing cycle — please try again.");
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-ink-muted shadow-card">
        Loading your subscriptions…
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <Repeat className="mx-auto mb-3 h-8 w-8 text-slate-300" />
        <p className="font-medium text-ink">Log in to see your subscriptions</p>
        <p className="mt-1 text-sm text-ink-muted">
          Your auto-ship subscriptions are tied to your SimpleRFID account.
        </p>
        {ssoEnabled && (
          <a
            href="/authentication/login"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            Log in with SimpleRFID
          </a>
        )}
      </div>
    );
  }

  if (subs.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <Repeat className="mx-auto mb-3 h-8 w-8 text-slate-300" />
        <p className="font-medium text-ink">No subscriptions yet</p>
        <p className="mt-1 text-sm text-ink-muted">
          Subscribe to a consumable from any product page to have it auto-ship. Your
          active subscriptions will show here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {subs.map((sub) => {
        const cadence =
          sub.intervalCount > 1
            ? `every ${sub.intervalCount} ${sub.interval}s`
            : `/ ${sub.interval}`;
        const nextBill = new Date(sub.currentPeriodEnd * 1000).toLocaleDateString();
        return (
          <div
            key={sub.id}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink">{sub.productName}</span>
                  <Badge tone="green">Auto-ship</Badge>
                </div>
                <p className="mt-1 text-sm text-ink-muted">
                  Qty {sub.qty} · {formatMoney(sub.unitAmountCents * sub.qty)} {cadence}
                  {" · "}
                  {sub.cancelAtPeriodEnd ? "ends" : "next bill"} {nextBill}
                </p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
              {sub.cancelAtPeriodEnd ? (
                <span className="text-sm font-medium text-amber-700">
                  Cancels on {nextBill}
                </span>
              ) : (
                <>
                  <label className="flex items-center gap-2 text-sm text-ink-muted">
                    Billing cycle:
                    <select
                      value={
                        CADENCES.find(
                          (c) =>
                            c.interval === sub.interval &&
                            c.intervalCount === sub.intervalCount,
                        )?.key ?? ""
                      }
                      onChange={(e) => changeCadence(sub.id, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm outline-none focus:border-brand-600"
                    >
                      {CADENCES.map((c) => (
                        <option key={c.key} value={c.key}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    onClick={() => cancel(sub.id)}
                    className="text-sm font-medium text-red-600 hover:underline"
                  >
                    Cancel subscription
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
      <p className="text-xs text-ink-subtle">
        Subscriptions are billed automatically by Stripe. Cancel keeps the current
        period, then stops future auto-ships.
      </p>
    </div>
  );
}

function InvoicesTab() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-card">
      <FileText className="mx-auto mb-3 h-8 w-8 text-slate-300" />
      <p className="font-medium text-ink">No invoices yet</p>
      <p className="mt-1 text-sm text-ink-muted">
        Every order generates an official invoice you can download — it appears on
        your order confirmation and is emailed to you. Once order history is
        persisted, all your invoices will be listed here.
      </p>
    </div>
  );
}

function TeamTab() {
  // Sample team until real accounts/roles arrive via SSO (Phase 3). No identity
  // endpoint on the X-Api-Key surface, so these are placeholders, clearly labelled.
  const members = [
    { name: "Account admin", email: "—", role: "Admin" },
    { name: "Sample buyer", email: "—", role: "Buyer" },
    { name: "Sample technician", email: "—", role: "Technician" },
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
