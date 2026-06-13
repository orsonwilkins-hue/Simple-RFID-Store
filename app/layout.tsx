import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/lib/cart-context";
import { SiteHeader } from "@/components/site-header";
import { PrototypeBanner } from "@/components/prototype-banner";

export const metadata: Metadata = {
  title: "Simple RFID Store",
  description:
    "Reorder consumables, manage subscriptions, and manage your Simple RFID account.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Safe to read on the server; only a boolean reaches the client.
  const stripeEnabled = Boolean(process.env.STRIPE_SECRET_KEY);

  return (
    <html lang="en">
      <body>
        <CartProvider>
          <PrototypeBanner stripeEnabled={stripeEnabled} />
          <SiteHeader />
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
          <footer className="border-t border-slate-200 py-8 text-center text-sm text-ink-subtle">
            Simple RFID · Customer Storefront prototype
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
