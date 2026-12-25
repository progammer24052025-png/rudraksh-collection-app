"use client";

import Link from "next/link";
import { ArrowRight, MapPin, Sparkles, Tag } from "lucide-react";

import { childrenOf, topLevelCategories } from "@/lib/categories";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const WOOD = "linear-gradient(100deg, #5b3a22 0%, #7a5134 18%, #6a4429 36%, #85593a 52%, #61402a 70%, #7a5134 86%, #5b3a22 100%)";

/**
 * "Shop" opens the shop's wardrobe: two wooden doors swing apart and each
 * department — Men, Women, Kids — hangs from a lit brass rail like a hang-tag,
 * with its categories underneath. Keyboard and screen-reader users get the
 * same links as a plain list; the doors are decoration (and skipped for
 * reduced motion).
 */
export function WardrobeMenu({
  categories,
  status,
  onNavigate,
  onPointerEnter,
  onPointerLeave,
  id,
}: {
  categories: Category[] | null;
  status: { open: boolean; label: string } | null;
  onNavigate: () => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
  id: string;
}) {
  const roots = categories ? topLevelCategories(categories).slice(0, 4) : [];

  return (
    <div
      id={id}

      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      className="absolute inset-x-0 top-full hidden px-4 pt-2 sm:px-6 lg:block lg:px-8"
    >
      <div className="wardrobe-open mx-auto max-w-7xl [perspective:1800px]">
        {/* The carcass: walnut frame around a warm, lit interior. */}
        <div className="relative rounded-[22px] p-2.5 shadow-[0_40px_70px_-30px_rgb(33_20_12/0.7)]" style={{ background: WOOD }}>
          <div className="boutique-wall paper-grain relative overflow-hidden rounded-[14px] px-8 pb-8 pt-12">
            {/* Light from the top of the cupboard, and the rail it falls on. */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40" style={{ background: "radial-gradient(60% 100% at 50% 0%, rgb(255 236 200 / 0.75), transparent 70%)" }} />
            <div aria-hidden className="absolute inset-x-6 top-6 h-[7px] rounded-full shadow-[0_6px_10px_-4px_rgb(58_31_23/0.5)]" style={{ background: "linear-gradient(to bottom, #fff3d6, #d9b679 35%, #b08d57 60%, #5e4522)" }} />

            <nav
              aria-label="Shop by department"
              className="relative grid gap-6"
              style={{ gridTemplateColumns: `repeat(${Math.max(roots.length, 3)}, minmax(0, 1fr)) minmax(0, 1.15fr)` }}
            >
              {roots.length === 0
                ? Array.from({ length: 3 }, (_, index) => <div key={index} className="h-48 animate-pulse rounded-2xl bg-white/50" />)
                : roots.map((root, index) => {
                    const children = childrenOf(categories ?? [], root.slug).slice(0, 7);
                    return (
                      <div key={root.slug} className="wardrobe-item relative pt-4" style={{ animationDelay: `${180 + index * 70}ms` }}>
                        {/* Hook up to the rail. */}
                        <svg aria-hidden viewBox="0 0 16 34" className="absolute -top-[25px] left-[26px] h-[34px] w-4 overflow-visible">
                          <path d="M8 33 V15 C8 11 2.5 10.5 2.5 6 C2.5 2.8 5 1 8 1 C11 1 13.5 3 13.5 6" fill="none" stroke="#8f8a82" strokeWidth="2" strokeLinecap="round" />
                          <path d="M8 33 V15 C8 11 2.5 10.5 2.5 6 C2.5 2.8 5 1 8 1" fill="none" stroke="#e9e6e0" strokeWidth="0.7" strokeLinecap="round" transform="translate(-0.6 -0.4)" />
                        </svg>
                        <Link
                          href={`/products?category=${root.slug}`}
                          onClick={onNavigate}
                          className="group relative inline-flex items-center gap-2 rounded-[4px] rounded-t-[12px] px-4 pb-2.5 pt-4 shadow-[0_8px_16px_-10px_rgb(58_31_23/0.6)] transition-transform hover:-rotate-2"
                          style={{ background: "linear-gradient(160deg, #f1e2c4, #e2cb9f 60%, #d6bb88)" }}
                        >
                          <span aria-hidden className="absolute left-1/2 top-1.5 size-[6px] -translate-x-1/2 rounded-full bg-[#fbf8f3] ring-1 ring-[#7a5c2e]/50" />
                          <span className="font-serif text-xl font-medium text-primary">{root.name}</span>
                          <ArrowRight className="h-4 w-4 text-brass-ink transition-transform group-hover:translate-x-0.5" />
                        </Link>
                        <ul className="mt-4 space-y-0.5">
                          {children.map((child) => (
                            <li key={child.slug}>
                              <Link
                                href={`/products?category=${child.slug}`}
                                onClick={onNavigate}
                                className="block rounded-lg px-2 py-1.5 text-[13.5px] font-medium text-foreground/75 transition-colors hover:bg-white/60 hover:text-bead"
                              >
                                {child.name}
                              </Link>
                            </li>
                          ))}
                          <li>
                            <Link href={`/products?category=${root.slug}`} onClick={onNavigate} className="block px-2 py-1.5 text-[12px] font-bold uppercase tracking-[0.14em] text-brass-ink hover:underline">
                              All {root.name}
                            </Link>
                          </li>
                        </ul>
                      </div>
                    );
                  })}
              {roots.length > 0 && roots.length < 3 && Array.from({ length: 3 - roots.length }, (_, index) => <div key={`gap-${index}`} />)}

              {/* The shelf on the right: quick ways in, and the real shop. */}
              <div className="wardrobe-item space-y-3" style={{ animationDelay: "460ms" }}>
                <Link href="/products?sort=newest" onClick={onNavigate} className="flex items-center gap-3 rounded-2xl bg-white/70 p-3.5 ring-1 ring-[#7a5c2e]/10 transition hover:bg-white">
                  <Sparkles className="h-5 w-5 text-brass-ink" />
                  <span>
                    <span className="block text-sm font-semibold">New on the rail</span>
                    <span className="block text-xs text-muted-foreground">The latest pieces in</span>
                  </span>
                </Link>
                <Link href="/offers" onClick={onNavigate} className="flex items-center gap-3 rounded-2xl bg-white/70 p-3.5 ring-1 ring-[#7a5c2e]/10 transition hover:bg-white">
                  <Tag className="h-5 w-5 text-bead" />
                  <span>
                    <span className="block text-sm font-semibold">Offers</span>
                    <span className="block text-xs text-muted-foreground">Today&apos;s savings</span>
                  </span>
                </Link>
                <Link href="/visit" onClick={onNavigate} className="block rounded-2xl bg-primary p-4 text-primary-foreground transition hover:bg-bead">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <MapPin className="h-4 w-4 text-brass" /> Visit us in Vadodara
                  </span>
                  {status ? (
                    <span className="mt-2 flex items-center gap-2 text-xs text-primary-foreground/80">
                      <span className={cn("size-2 rounded-full", status.open ? "bg-[#6fcf7f] shadow-[0_0_0_3px_rgb(111_207_127/0.25)]" : "bg-[#d7a35a]")} />
                      {status.label}
                    </span>
                  ) : (
                    <span className="mt-2 block text-xs text-primary-foreground/80">Try it on at the counter</span>
                  )}
                </Link>
              </div>
            </nav>
          </div>

          {/* The doors, swinging open each time the wardrobe opens. */}
          <div aria-hidden className="wardrobe-door wardrobe-door-left pointer-events-none absolute inset-y-2.5 left-2.5 w-[calc(50%-10px)] rounded-l-[14px]" style={{ background: WOOD }}>
            <DoorPanel side="left" />
          </div>
          <div aria-hidden className="wardrobe-door wardrobe-door-right pointer-events-none absolute inset-y-2.5 right-2.5 w-[calc(50%-10px)] rounded-r-[14px]" style={{ background: WOOD }}>
            <DoorPanel side="right" />
          </div>
        </div>
      </div>
    </div>
  );
}

function DoorPanel({ side }: { side: "left" | "right" }) {
  return (
    <>
      <span className="absolute inset-5 rounded-[10px] shadow-[inset_0_0_0_2px_rgb(255_255_255/0.08),inset_0_2px_8px_rgb(0_0_0/0.35)]" />
      <span className="absolute inset-9 rounded-[8px] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]" />
      <span
        className={cn("absolute top-1/2 h-14 w-2.5 -translate-y-1/2 rounded-full shadow-[0_2px_4px_rgb(0_0_0/0.4)]", side === "left" ? "right-4" : "left-4")}
        style={{ background: "linear-gradient(to bottom, #f6e7c4, #b08d57 50%, #5e4522)" }}
      />
    </>
  );
}
