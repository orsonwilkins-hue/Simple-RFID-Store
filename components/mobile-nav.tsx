"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Store, ShoppingCart, User, ClipboardList } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", label: "Reorder", icon: Home },
  { href: "/products", label: "Shop", icon: Store },
  { href: "/cart", label: "Cart", icon: ShoppingCart, cart: true },
  { href: "/account", label: "Account", icon: User },
  { href: "/owner", label: "Ops", icon: ClipboardList },
];

/** Fixed bottom tab bar shown only on small screens. */
export function MobileNav() {
  const pathname = usePathname();
  const { count } = useCart();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-navy-border bg-navy/95 backdrop-blur sm:hidden">
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors",
                active ? "text-green" : "text-white/50 hover:text-white/80",
              )}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {item.cart && count > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-green px-1 text-[10px] font-semibold text-navy">
                    {count}
                  </span>
                )}
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
