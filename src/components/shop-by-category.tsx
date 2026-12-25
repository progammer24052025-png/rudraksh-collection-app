"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "@/components/store-image";
import { ArrowRight } from "lucide-react";

import { fetchCategories } from "@/lib/firebase";
import { buildSeedCategories, childrenOf, normaliseCategory, topLevelCategories } from "@/lib/categories";
import { collectionImages } from "@/lib/config";
import type { Product } from "@/lib/store-data";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const FALLBACK_IMAGE = collectionImages.kids;
const WOOD = "linear-gradient(100deg, #5b3a22 0%, #7a5134 22%, #6a4429 40%, #85593a 58%, #61402a 78%, #5b3a22 100%)";

/**
 * Option B — Shop by Category as the shop's doorways: one arched door for
 * each department (Men, Women, Kids). The door you point at or tap swings
 * wider and shows its collections. Photos: the department's own (Admin →
 * Collections), else the newest real piece from that department.
 */
export function ShopByCategory({ products = [] }: { products?: Product[] }) {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchCategories()
      .then((list) => {
        if (cancelled) return;
        setCategories(list.length ? list.map(normaliseCategory) : buildSeedCategories().map(normaliseCategory));
      })
      .catch(() => {
        if (!cancelled) setCategories(buildSeedCategories().map(normaliseCategory));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const doors = useMemo(() => {
    if (!categories) return [];
    const newest = [...products].filter((product) => product.images.length).sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    return topLevelCategories(categories)
      .slice(0, 4)
      .map((department) => {
        const children = childrenOf(categories, department.slug);
        const slugs = new Set([department.slug, ...children.map((child) => child.slug)]);
        const piece = newest.find((product) => product.category_slug && slugs.has(product.category_slug));
        const image = department.image || piece?.images[0] || collectionImages[department.slug] || FALLBACK_IMAGE;
        return { department, children, image };
      });
  }, [categories, products]);

  const current = doors[Math.min(active, Math.max(0, doors.length - 1))];

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div data-reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow eyebrow-start">Categories</p>
          <h2 className="mt-3 font-serif text-3xl font-medium sm:text-[2.6rem]">Shop by Category</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">Step through the door for who you are dressing, then pick the occasion.</p>
        </div>
        <Link
          href="/collections"
          className="inline-flex items-center gap-1.5 rounded-full border border-input bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-brass hover:bg-accent"
        >
          All collections <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!categories ? (
        <div className="flex h-[340px] gap-3 sm:h-[520px] sm:gap-5">
          {[0, 1, 2].map((index) => (
            <div key={index} className={cn("animate-pulse rounded-t-[999px] rounded-b-[16px] bg-muted", index === 0 ? "flex-[1.8]" : "flex-1")} />
          ))}
        </div>
      ) : (
        <>
          <div className="flex h-[340px] gap-2.5 sm:h-[520px] sm:gap-5">
            {doors.map(({ department, children, image }, index) => {
              const open = index === active;
              return (
                <Link
                  key={department.slug}
                  href={`/products?category=${department.slug}`}
                  onPointerEnter={(event) => event.pointerType === "mouse" && setActive(index)}
                  onFocus={() => setActive(index)}
                  onClick={(event) => {
                    // On touch, the first tap opens the door; the second goes in.
                    if (!open && window.matchMedia("(hover: none)").matches) {
                      event.preventDefault();
                      setActive(index);
                    }
                  }}
                  aria-label={`${department.name}${children.length ? `, ${children.length} collections` : ""}`}
                  className={cn(
                    "group relative min-w-0 rounded-t-[999px] rounded-b-[16px] p-2 shadow-[0_30px_50px_-30px_rgb(33_20_12/0.7)] transition-[flex-grow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-2.5",
                    open ? "flex-[1.9]" : "flex-1",
                  )}
                  style={{ background: WOOD }}
                >
                  {/* Brass keystone at the top of the arch. */}
                  <span aria-hidden className="absolute left-1/2 top-0.5 z-10 h-4 w-6 -translate-x-1/2 rounded-b-md shadow" style={{ background: "linear-gradient(to bottom, #f6e7c4, #b08d57 60%, #7a5c2e)" }} />
                  <span className="relative block h-full overflow-hidden rounded-t-[999px] rounded-b-[10px] bg-muted">
                    <Image
                      src={image}
                      alt=""
                      fill
                      unoptimized={image.startsWith("data:")}
                      sizes="(max-width: 640px) 50vw, 40vw"
                      className={cn("object-cover transition-transform duration-[1200ms]", open ? "scale-100" : "scale-110")}
                    />
                    <span aria-hidden className={cn("absolute inset-0 transition-opacity duration-700", open ? "bg-gradient-to-t from-[#211a16]/80 via-[#211a16]/10 to-transparent" : "bg-[#211a16]/40")} />
                    {/* Light spilling out of the open door. */}
                    <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1/2 transition-opacity duration-700", open ? "opacity-100" : "opacity-0")} style={{ background: "radial-gradient(60% 80% at 50% 0%, rgb(255 233 190 / 0.35), transparent 70%)" }} />

                    {/* Brass nameplate. */}
                    <span className="absolute inset-x-0 bottom-0 flex flex-col items-center p-3 text-center sm:p-6">
                      <span className="rounded-[6px] px-3 py-1.5 shadow-[0_6px_14px_-6px_rgb(0_0_0/0.6)] sm:px-5 sm:py-2" style={{ background: "linear-gradient(160deg, #f1e2c4, #d9b679 60%, #b08d57)" }}>
                        <span className="block font-serif text-lg leading-none text-primary sm:text-3xl">{department.name}</span>
                      </span>
                      <span className={cn("mt-3 hidden items-center gap-1 text-xs font-semibold text-white transition-opacity duration-500 sm:flex", open ? "opacity-100" : "opacity-0")}>
                        {children.length ? `${children.length} collection${children.length === 1 ? "" : "s"} · ` : ""}Step inside <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          {/* The open door's collections. */}
          {current && current.children.length > 0 && (
            <div key={current.department.slug} className="animate-in fade-in slide-in-from-bottom-1 mt-6 flex flex-wrap items-center gap-2 duration-500">
              <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.2em] text-brass-ink">{current.department.name}</span>
              {current.children.slice(0, 8).map((child) => (
                <Link
                  key={child.slug}
                  href={`/products?category=${child.slug}`}
                  className="rounded-full border border-border bg-card px-3.5 py-1.5 text-[13px] font-semibold text-muted-foreground transition-colors hover:border-brass hover:bg-accent hover:text-foreground"
                >
                  {child.name}
                </Link>
              ))}
              <Link href={`/products?category=${current.department.slug}`} className="ml-1 inline-flex items-center gap-1 text-[13px] font-bold text-bead hover:underline">
                All {current.department.name} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </>
      )}
    </section>
  );
}
