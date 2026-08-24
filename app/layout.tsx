import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";
import { CatalogProvider } from "@/lib/catalog-context";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
});
import { CartProvider } from "@/lib/cart-context";
import { AuthProvider } from "@/lib/auth-context";
import { SiteHeader } from "@/components/site-header";
import { MobileNav } from "@/components/mobile-nav";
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
    <html lang="en" className={poppins.variable}>
      <body>
        <AuthProvider>
        <CatalogProvider>
          <CartProvider>
            <PrototypeBanner stripeEnabled={stripeEnabled} />
            <SiteHeader />
            {/* Extra bottom padding on mobile so content clears the fixed tab bar. */}
            <main className="mx-auto max-w-6xl px-4 py-8 pb-24 sm:pb-8">
              {children}
            </main>
            <footer className="border-t border-navy-border bg-navy py-10 pb-24 text-center text-sm text-white/50 sm:pb-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://assets.cdn.filesafe.space/2ztu8COPyUXvKrxfxzBR/media/67b8eca700fe9806e0dc23e1.png"
                alt="Simple RFID"
                className="mx-auto mb-3 h-6 w-auto opacity-80"
              />
              Customer Storefront · © Simple RFID
            </footer>
            <MobileNav />
          </CartProvider>
        </CatalogProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
