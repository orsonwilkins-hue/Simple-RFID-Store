"use client";

import Link from "next/link";
import { ShoppingCart, User, LogIn, LogOut } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";

const LOGO =
  "https://assets.cdn.filesafe.space/2ztu8COPyUXvKrxfxzBR/media/67b8eca700fe9806e0dc23e1.png";

const NAV = [
  { href: "/", label: "Reorder" },
  { href: "/products", label: "Shop" },
  { href: "/account", label: "My Account" },
  { href: "/owner", label: "Ops" },
];

export function SiteHeader() {
  const { count } = useCart();
  const { user, loading, ssoEnabled } = useAuth();
  return (
    <header className="sticky top-0 z-30 border-b border-navy-border bg-navy/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
        <Link href="/" className="flex items-center" aria-label="Simple RFID — home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO} alt="Simple RFID" className="h-7 w-auto" />
        </Link>

        <nav className="hidden items-center gap-1 sm:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* SimpleRFID SSO login / logout */}
          {!loading && ssoEnabled && (
            <>
              {user ? (
                <div className="flex items-center gap-1">
                  <span className="hidden max-w-[10rem] truncate text-sm font-medium text-white/90 sm:inline">
                    {user.name}
                  </span>
                  <a
                    href="/authentication/logout"
                    className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Log out"
                  >
                    <LogOut className="h-4 w-4" />
                    <span className="hidden sm:inline">Log out</span>
                  </a>
                </div>
              ) : (
                <a
                  href="/authentication/login"
                  className="flex h-10 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-sm font-medium text-white transition-colors hover:bg-white/20"
                >
                  <LogIn className="h-4 w-4" />
                  <span className="hidden sm:inline">Log in with SimpleRFID</span>
                  <span className="sm:hidden">Log in</span>
                </a>
              )}
            </>
          )}
          <Link
            href="/account"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="My account"
          >
            <User className="h-5 w-5" />
          </Link>
          <Link
            href="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-lg text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Cart"
          >
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-green px-1 text-xs font-semibold text-navy">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
