"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, Search, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-store";
import { cn } from "@/lib/utils";
import { OPEN_SEARCH_EVENT } from "./header";

const item = (on: boolean) =>
  cn("flex h-14 flex-1 flex-col items-center justify-center gap-1 text-xs", on ? "font-medium text-foreground" : "text-muted-foreground");

/**
 * Phone-only menu along the bottom edge: Home, Shop, Search, Bag. Hidden on
 * product pages (they have their own sticky Add-to-Bag bar) and on checkout,
 * where a second fixed bar would only crowd the form.
 */
export function MobileTabBar() {
  const pathname = usePathname() ?? "/";
  const count = useCart((s) => s.count());
  const openCart = useCart((s) => s.open);
  // Cart count lives in localStorage; render it only after mount so the
  // server HTML and first client render agree.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (/^\/products\/[^/]+/.test(pathname) || pathname.startsWith("/checkout")) return null;

  const shop = pathname === "/products" || pathname.startsWith("/category");
  const icon = { className: "h-5 w-5", strokeWidth: 1.6, "aria-hidden": true } as const;

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <Link href="/" className={item(pathname === "/")} aria-current={pathname === "/" ? "page" : undefined}>
        <Home {...icon} />
        Home
      </Link>
      <Link href="/products" className={item(shop)} aria-current={pathname === "/products" ? "page" : undefined}>
        <LayoutGrid {...icon} />
        Shop
      </Link>
      <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SEARCH_EVENT))} className={item(false)}>
        <Search {...icon} />
        Search
      </button>
      <button
        type="button"
        onClick={openCart}
        className={item(pathname === "/cart")}
        aria-label={mounted && count > 0 ? `Bag, ${count} items` : "Bag"}
      >
        <span className="relative">
          <ShoppingBag {...icon} />
          {mounted && count > 0 && (
            <span className="absolute -right-2.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-foreground px-1 text-[11px] font-semibold text-background">
              {count}
            </span>
          )}
        </span>
        Bag
      </button>
    </nav>
  );
}
