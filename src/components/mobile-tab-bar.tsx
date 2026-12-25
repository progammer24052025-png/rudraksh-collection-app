"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, Search, Shirt } from "lucide-react";

import { useCart } from "@/lib/cart-context";
import { cn } from "@/lib/utils";

/** Pages with their own bar at the bottom (add to bag, place order) keep the screen to themselves. */
const HIDDEN_ON = [/^\/products\/[^/]+/, /^\/checkout/, /^\/cart/, /^\/admin/, /^\/invoice/];

/**
 * The phone's thumb bar: Home, Shop, Search, Wishlist and the bag, always in
 * reach while the header steps out of the way. Hidden from tablet size up.
 */
export function MobileTabBar({ bagIcon, onSearch }: { bagIcon: (full: boolean) => React.ReactNode; onSearch: () => void }) {
  const pathname = usePathname() ?? "/";
  const { getCartCount, isHydrated, openBag } = useCart();
  const count = isHydrated ? getCartCount() : 0;
  if (HIDDEN_ON.some((pattern) => pattern.test(pathname))) return null;

  const item = "flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1.5 text-[10.5px] font-semibold";
  const tone = (active: boolean) => (active ? "text-primary" : "text-foreground/55");
  const dot = (active: boolean) =>
    active ? <span aria-hidden className="absolute top-0 h-[3px] w-6 rounded-b-full bg-brass" /> : null;

  return (
    <nav
      data-tab-bar
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto flex h-14 max-w-md items-stretch">
        <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={cn(item, "relative", tone(pathname === "/"))}>
          {dot(pathname === "/")}
          <Home className="h-5 w-5" />
          Home
        </Link>
        <Link href="/products" aria-current={pathname === "/products" ? "page" : undefined} className={cn(item, "relative", tone(pathname === "/products"))}>
          {dot(pathname === "/products")}
          <Shirt className="h-5 w-5" />
          Shop
        </Link>
        <button type="button" onClick={onSearch} className={cn(item, tone(false))}>
          <Search className="h-5 w-5" />
          Search
        </button>
        <Link href="/wishlist" aria-current={pathname === "/wishlist" ? "page" : undefined} className={cn(item, "relative", tone(pathname === "/wishlist"))}>
          {dot(pathname === "/wishlist")}
          <Heart className="h-5 w-5" />
          Wishlist
        </Link>
        <button
          type="button"
          data-bag-target
          onClick={() => openBag()}
          aria-label={count ? `Bag, ${count} ${count === 1 ? "item" : "items"}` : "Bag"}
          className={cn(item, tone(false))}
        >
          <span className="relative">
            {bagIcon(count > 0)}
            {count > 0 && (
              <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brass px-1 text-[9.5px] font-bold leading-none text-white ring-2 ring-background">
                {count}
              </span>
            )}
          </span>
          Bag
        </button>
      </div>
    </nav>
  );
}
