"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Heart, Menu, User } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { BrandSeal } from "@/components/kit/brand-mark";
import { HeaderSearch } from "@/components/header-search";
import { WardrobeMenu } from "@/components/wardrobe-menu";
import { MobileTabBar } from "@/components/mobile-tab-bar";
import { Kite } from "@/components/festival-sky";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart-context";
import { useStore } from "@/lib/store-context";
import { fetchCategories } from "@/lib/firebase";
import { buildSeedCategories, normaliseCategory } from "@/lib/categories";
import { useFestival, type FestivalId } from "@/lib/festivals";
import { formatPrice } from "@/lib/store-data";
import { useShopStatus } from "@/lib/use-shop-status";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Shop", href: "/products", wardrobe: true },
  { label: "Offers", href: "/offers" },
  { label: "Collections", href: "/collections" },
  { label: "Brands", href: "/brands" },
  { label: "Our Story", href: "/story" },
  { label: "Visit Store", href: "/visit" },
] as { label: string; href: string; wardrobe?: boolean }[];

/** Fired by the phone's bottom bar to bring the header back and focus its search. */
export const FOCUS_SEARCH_EVENT = "rc:focus-search";

/**
 * The shopfront header.
 * - Top bar: the announcement, and whether the Vadodara shop is open right now.
 * - The mala seal counts beads as the visitor scrolls down the page.
 * - "Shop" opens the wardrobe: doors swing apart onto every department.
 * - Search is always on show, with live results.
 * - It steps out of the way while scrolling down and returns on the way up.
 * - Festival days add a garland or lights along its lower edge.
 */
export function Header() {
  const { getCartCount, getCartTotal, getProduct, items, isHydrated, openBag } = useCart();
  const store = useStore();
  const pathname = usePathname() ?? "/";
  const festival = useFestival();
  const uttarayan = festival?.id === "uttarayan";
  const status = useShopStatus();
  const wardrobeId = useId();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [progress, setProgress] = useState(0);
  const [wardrobe, setWardrobe] = useState(false);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const openTimer = useRef<number | undefined>(undefined);

  const cartCount = isHydrated ? getCartCount() : 0;
  // Only show a total when every piece's price is known, never a partial one.
  const total = isHydrated && items.length && items.every((item) => getProduct(item.productId)) ? getCartTotal() : 0;

  // Scroll: compact shadow, hide on the way down, return on the way up, and count beads.
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 24);
      const busy = headerRef.current?.contains(document.activeElement) && document.activeElement !== document.body;
      if (y < 140 || busy) setHidden(false);
      else if (y > last + 8) setHidden(true);
      else if (y < last - 8) setHidden(false);
      last = y;
      const room = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(room > 0 ? Math.round((y / room) * 22) / 22 : 0);
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  // The phone's bottom bar asks for search: come back and focus it.
  useEffect(() => {
    const focus = () => {
      setHidden(false);
      window.setTimeout(() => headerRef.current?.querySelector<HTMLInputElement>("[data-mobile-search] input")?.focus(), 60);
    };
    window.addEventListener(FOCUS_SEARCH_EVENT, focus);
    return () => window.removeEventListener(FOCUS_SEARCH_EVENT, focus);
  }, []);

  // Close the wardrobe when the page changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWardrobe(false);
  }, [pathname]);

  const loadCategories = useCallback(() => {
    if (categories) return;
    fetchCategories()
      .then((list) => setCategories(list.length ? list.map(normaliseCategory) : buildSeedCategories()))
      .catch(() => setCategories(buildSeedCategories()));
  }, [categories]);

  const openWardrobe = (delay = 140) => {
    window.clearTimeout(closeTimer.current);
    loadCategories();
    window.clearTimeout(openTimer.current);
    openTimer.current = window.setTimeout(() => setWardrobe(true), delay);
  };
  const closeWardrobe = (delay = 220) => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setWardrobe(false), delay);
  };

  useEffect(() => {
    if (!wardrobe) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setWardrobe(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [wardrobe]);

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-50 w-full transition-[transform,background-color,box-shadow,border-color] duration-300 ease-out",
          hidden && !wardrobe ? "-translate-y-full" : "translate-y-0",
          scrolled || wardrobe
            ? "border-b border-border/80 bg-background/90 shadow-[0_10px_30px_-24px_rgb(58_31_23/0.5)] backdrop-blur-md supports-[backdrop-filter]:bg-background/80"
            : "border-b border-transparent bg-background/0",
        )}
      >
        {(store.announcement || status || uttarayan) && (
          <div className="relative bg-primary text-primary-foreground">
            <div className="mx-auto flex min-h-8 max-w-7xl items-center justify-center px-4 py-1.5 text-center text-[12px] font-medium tracking-[0.05em] sm:px-6 sm:text-[13px] lg:px-8">
              {uttarayan && (
                <span
                  className={cn(
                    "items-center gap-1.5 whitespace-nowrap font-semibold text-[#fde68a]",
                    store.announcement ? "absolute left-4 hidden md:flex lg:left-8" : "flex",
                  )}
                >
                  <Kite size={11} body="#E11D48" half="#FDE047" tail="#16A34A" />
                  Happy Uttarayan · Kai po che!
                </span>
              )}
              {store.announcement ? (
                <span className="min-w-0">
                  <span aria-hidden className="mr-2 inline-block size-1.5 -translate-y-px rounded-full bg-brass align-middle" />
                  {store.announcement}
                  <span aria-hidden className="ml-2 inline-block size-1.5 -translate-y-px rounded-full bg-brass align-middle" />
                </span>
              ) : null}
              {status && (
                <Link
                  href="/visit"
                  className={cn(
                    "items-center gap-2 whitespace-nowrap text-[12px] text-primary-foreground/85 hover:text-primary-foreground",
                    store.announcement ? "absolute right-4 hidden md:flex lg:right-8" : "flex",
                  )}
                >
                  <span className="relative flex size-2">
                    {status.open && <span className="absolute inset-0 animate-ping rounded-full bg-[#6fcf7f] opacity-60 motion-reduce:hidden" />}
                    <span className={cn("relative size-2 rounded-full", status.open ? "bg-[#6fcf7f]" : "bg-[#d7a35a]")} />
                  </span>
                  <span>Vadodara shop · {status.label}</span>
                </Link>
              )}
            </div>
          </div>
        )}

        <div className="relative" onPointerLeave={() => wardrobe && closeWardrobe()}>
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:h-[72px] lg:px-8">
            <div className="flex items-center lg:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="size-9 sm:size-10" aria-label="Open menu">
                    <Menu className="h-5 w-5" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-80 p-0" aria-describedby={undefined}>
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  <MobileNav status={status} />
                </SheetContent>
              </Sheet>
            </div>

            <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-2.5" aria-label="Rudraksh Collection, home">
              <BrandSeal size={28} progress={progress} className="shrink-0 sm:hidden" />
              <BrandSeal size={34} progress={progress} className="hidden shrink-0 sm:block" />
              <span className="flex min-w-0 flex-col leading-none">
                <span className="truncate font-serif text-[0.98rem] font-medium tracking-[-0.025em] min-[400px]:text-lg sm:text-[1.45rem] sm:tracking-tight">
                  Rudraksh Collection
                </span>
                <span className="mt-1 hidden text-[9.5px] font-bold uppercase tracking-[0.32em] text-brass-ink sm:block">
                  Men · Women · Kids · Vadodara
                </span>
              </span>
            </Link>

            <nav className="hidden lg:flex lg:items-center lg:gap-0.5" aria-label="Main">
              {NAV_LINKS.map((link) => {
                const current = link.href === "/products" ? pathname.startsWith("/products") : pathname === link.href;
                return (
                  <div
                    key={link.href}
                    className={cn("relative flex items-center", link.label === "Our Story" && "hidden xl:flex")}
                    onPointerEnter={link.wardrobe ? (event) => event.pointerType === "mouse" && openWardrobe() : undefined}
                  >
                    <Link
                      href={link.href}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "group relative whitespace-nowrap py-2 pl-2.5 text-[13.5px] font-semibold transition-colors xl:pl-3",
                        link.wardrobe ? "pr-1" : "pr-2.5 xl:pr-3",
                        current || (link.wardrobe && wardrobe) ? "text-foreground" : "text-foreground/65 hover:text-foreground",
                      )}
                    >
                      {link.label}
                      <span
                        aria-hidden
                        className={cn(
                          "absolute -bottom-0.5 left-2.5 right-1 h-[2px] origin-center rounded-full bg-brass transition-transform duration-300 xl:left-3",
                          !link.wardrobe && "right-2.5 xl:right-3",
                          current || (link.wardrobe && wardrobe) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                        )}
                      />
                    </Link>
                    {link.wardrobe && (
                      <button
                        type="button"
                        aria-expanded={wardrobe}
                        aria-controls={wardrobeId}
                        aria-label={wardrobe ? "Close the shop menu" : "Open the shop menu"}
                        onClick={() => (wardrobe ? setWardrobe(false) : openWardrobe(0))}
                        className="mr-1 rounded-full p-1 text-foreground/60 hover:bg-accent hover:text-foreground"
                      >
                        <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", wardrobe && "rotate-180")} />
                      </button>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
              <HeaderSearch className="hidden w-[230px] xl:block 2xl:w-[280px]" />
              <Button variant="ghost" size="icon" asChild className="hidden sm:flex" aria-label="Wishlist">
                <Link href="/wishlist">
                  <Heart className="h-5 w-5" />
                </Link>
              </Button>
              <Button variant="ghost" size="icon" asChild className="size-9 sm:size-10" aria-label="Account">
                <Link href="/account">
                  <User className="h-5 w-5" />
                </Link>
              </Button>
              <button
                type="button"
                data-bag-target
                onClick={() => openBag()}
                className={cn(
                  "relative flex h-9 items-center gap-1.5 rounded-full transition-colors sm:h-10",
                  total > 0 ? "pl-2 pr-3 hover:bg-accent md:border md:border-border md:bg-card" : "w-9 justify-center hover:bg-accent sm:w-10",
                )}
                aria-label={
                  cartCount > 0 ? `Bag, ${cartCount} ${cartCount === 1 ? "item" : "items"}${total ? `, ${formatPrice(total)}` : ""}` : "Bag"
                }
              >
                <span className="relative">
                  <PaperBagIcon full={cartCount > 0} />
                  {cartCount > 0 && (
                    <span className="absolute -right-2 -top-1.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-brass px-1 text-[10px] font-bold leading-none text-white ring-2 ring-background">
                      {cartCount}
                    </span>
                  )}
                </span>
                {total > 0 && <span className="hidden pl-1.5 text-[13px] font-bold tabular-nums md:inline">{formatPrice(total)}</span>}
              </button>
            </div>
          </div>

          {/* Phones and tablets: search gets its own row, always on show. */}
          <div data-mobile-search className="px-3 pb-2.5 sm:px-6 xl:hidden">
            <HeaderSearch className="mx-auto max-w-2xl" />
          </div>

          {wardrobe && (
            <WardrobeMenu
              id={wardrobeId}
              categories={categories}
              status={status}
              onNavigate={() => setWardrobe(false)}
              onPointerEnter={() => window.clearTimeout(closeTimer.current)}
              onPointerLeave={() => closeWardrobe()}
            />
          )}
        </div>

        {festival && <FestiveEdge id={festival.id} hidden={hidden && !wardrobe} />}
      </header>
      <MobileTabBar
        bagIcon={(full) => <PaperBagIcon full={full} className="h-5 w-5" />}
        onSearch={() => window.dispatchEvent(new Event(FOCUS_SEARCH_EVENT))}
      />
    </>
  );
}

/** A thin garland or string of lights along the header's lower edge on festival days. */
function FestiveEdge({ id, hidden }: { id: FestivalId; hidden: boolean }) {
  const count = 48;
  const palette =
    id === "navratri"
      ? ["#f59e0b", "#f97316", "#fbbf24"]
      : id === "holi"
        ? ["#ec4899", "#facc15", "#22c55e", "#3b82f6"]
        : id === "uttarayan"
          ? ["#e11d48", "#2563eb", "#16a34a", "#f59e0b"]
          : ["#ffcf66", "#e2574c", "#6fae6a", "#ffe39a"];
  const bulbs = id === "diwali" || id === "lights";
  if (id === "uttarayan") {
    // A manja strung along the header with little kites tied to it.
    const kites = 22;
    return (
      <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-full h-5 overflow-hidden transition-opacity duration-200", hidden && "opacity-0")}>
        <svg className="absolute inset-x-0 top-0 h-2 w-full" preserveAspectRatio="none" viewBox="0 0 100 8">
          <path d="M0 1 Q 12.5 6 25 1 T 50 1 T 75 1 T 100 1" fill="none" stroke="#8E4337" strokeOpacity="0.5" strokeWidth="0.25" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="flex justify-around px-2">
          {Array.from({ length: kites }, (_, index) => (
            <span key={index} className="festive-sway block origin-top" style={{ marginTop: Math.sin(((index + 0.5) / kites) * Math.PI * 4) ** 2 * 4, animationDelay: `${(index * 0.37) % 3.6}s` }}>
              <svg width="9" height="12" viewBox="0 0 10 13">
                <path d="M5 0 L10 5 L5 11 L0 5 Z" fill={palette[index % palette.length]} />
                <path d="M5 0 L10 5 L5 5 Z" fill="#fde047" fillOpacity="0.85" />
                <path d="M5 11 L4 13 L6 13 Z" fill={palette[(index + 1) % palette.length]} />
              </svg>
            </span>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 top-full flex h-3 justify-between overflow-hidden px-1 transition-opacity duration-200", hidden && "opacity-0")}>
      {Array.from({ length: count }, (_, index) => {
        const dip = Math.sin((index / count) * Math.PI * 12) ** 2;
        return (
          <span
            key={index}
            className={cn("block shrink-0 rounded-full", bulbs && "festive-twinkle")}
            style={{
              width: bulbs ? 4 : 6,
              height: bulbs ? 5 : 6,
              marginTop: dip * 5,
              background: palette[index % palette.length],
              boxShadow: bulbs ? `0 0 6px ${palette[index % palette.length]}` : undefined,
              animationDelay: bulbs ? `${(index * 0.29) % 2.4}s` : undefined,
            }}
          />
        );
      })}
    </div>
  );
}

function MobileNav({ status }: { status: { open: boolean; label: string } | null }) {
  const links = [...NAV_LINKS, { label: "Contact", href: "/contact" }];
  return (
    <div className="flex h-full flex-col">
      <div className="boutique-wall border-b border-border p-5">
        <span className="flex items-center gap-3">
          <BrandSeal size={36} />
          <span className="flex flex-col leading-none">
            <span className="font-serif text-xl font-medium">Rudraksh Collection</span>
            <span className="mt-1.5 text-[10px] font-bold uppercase tracking-[0.3em] text-brass-ink">Men · Women · Kids</span>
          </span>
        </span>
        {status && (
          <Link href="/visit" className="mt-4 flex items-center gap-2 rounded-full bg-card/80 px-3 py-1.5 text-xs font-semibold ring-1 ring-border">
            <span className={cn("size-2 rounded-full", status.open ? "bg-[#3fa35a]" : "bg-[#d7a35a]")} />
            Vadodara shop · {status.label}
          </Link>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto p-4">
        <div className="space-y-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center rounded-xl px-3 py-3 text-[15px] font-semibold transition-colors hover:bg-accent hover:text-bead"
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="mt-4 space-y-1 border-t border-border pt-4">
          {[
            { label: "My Account", href: "/account" },
            { label: "Wishlist", href: "/wishlist" },
            { label: "Track Order", href: "/track-order" },
            { label: "FAQs", href: "/faq" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center rounded-xl px-3 py-3 text-[15px] font-semibold transition-colors hover:bg-accent hover:text-bead"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

/** The shop's paper carrier bag in miniature; it fills with tissue once something is in it. */
export function PaperBagIcon({ full, className = "h-[22px] w-[22px]" }: { full: boolean; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
      <path d="M8.5 9V6.5a3.5 3.5 0 0 1 7 0V9" strokeLinecap="round" />
      {full && <path d="M8 9.2c1.2-1.6 2.6-2 4-1 1.4-1 2.8-.6 4 1" stroke="var(--color-brass)" strokeLinecap="round" />}
      <path d="M5.2 9h13.6l-.9 11.2a1 1 0 0 1-1 .8H7.1a1 1 0 0 1-1-.8L5.2 9Z" />
      <path d="M5.4 11.6h13.2" strokeOpacity="0.45" />
      <circle cx="8.5" cy="10.3" r="0.55" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="10.3" r="0.55" fill="currentColor" stroke="none" />
    </svg>
  );
}
