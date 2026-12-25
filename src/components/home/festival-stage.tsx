"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";

import Image from "@/components/store-image";
import { FestivalDecor } from "@/components/ui/festival-decor";
import { Button } from "@/components/ui/button";
import { isBannerLive, subscribeBanners } from "@/lib/firebase";
import type { Festival } from "@/lib/festivals";
import { newPieces } from "@/lib/new-pieces";
import { effectivePrice, formatPrice, type Product } from "@/lib/store-data";
import { useStore } from "@/lib/store-context";
import type { Banner } from "@/lib/types";
import { cn } from "@/lib/utils";

const SLIDE_MS = 6500;

type Slide = { kind: "banner"; banner: Banner } | { kind: "edit" };

/**
 * Option D — during a festival the top of the home page becomes a stage,
 * dressed for the festival (lights for Diwali, a toran for Navratri…).
 * Its slides are the owner's own: Admin → Banners with the placement
 * "Homepage — festival stage" (photo, words, link, dates). With none saved
 * it shows one slide of real new pieces under the festival's heading, so
 * nothing is invented.
 */
export function FestivalStage({ festival, products }: { festival: Festival; products: Product[] }) {
  const store = useStore();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [width, setWidth] = useState(0);
  const stageRef = useRef<HTMLElement>(null);

  useEffect(() => subscribeBanners(setBanners), []);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const slides: Slide[] = banners
    .filter((banner) => banner.placement === "festival_stage" && isBannerLive(banner))
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
    .map((banner) => ({ kind: "banner" as const, banner }));
  if (slides.length === 0) slides.push({ kind: "edit" });
  const count = slides.length;
  const active = Math.min(index, count - 1);

  // Slides move on by themselves, except for reduced motion, a hover, focus inside, or the pause button.
  useEffect(() => {
    if (count < 2 || paused || userPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setIndex((value) => (value + 1) % count), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [count, paused, userPaused, active]);

  const go = (step: number) => setIndex((value) => (value + step + count) % count);

  return (
    <section
      ref={stageRef}
      data-hero-scale
      aria-roledescription="carousel"
      aria-label={festival.eyebrow}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget as Node) && setPaused(false)}
      className="relative overflow-hidden bg-primary text-primary-foreground"
    >
      {/* Night sky behind the stage, warmed from the top like a lit pandal. */}
      <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(80% 70% at 50% 0%, rgb(176 141 87 / 0.35), transparent 70%), radial-gradient(60% 60% at 85% 100%, rgb(142 67 55 / 0.45), transparent 70%)" }} />
      <div aria-hidden className="absolute inset-0 opacity-60">
        <FestivalDecor id={festival.id} layer="wall" width={width} railY={18} />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24">
        <span className="absolute inset-x-0 top-[18px] h-px bg-[#d9b679]/40" />
        <FestivalDecor id={festival.id} layer="rail" width={width} railY={18} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-32 sm:px-6 lg:flex lg:min-h-[78vh] lg:flex-col lg:justify-center lg:px-8 lg:pt-36">
        {/* The page's one heading names the shop, what it sells and where. */}
        <h1 className="eyebrow eyebrow-start mb-5 !tracking-[0.22em] !text-[#d9b679]">
          {store.name} — Clothing for Men, Women &amp; Kids in {store.city}
        </h1>

        <div className="relative">
          {slides.map((slide, slideIndex) => (
            <div
              key={slide.kind === "banner" ? slide.banner.id : "edit"}
              role="group"
              aria-roledescription="slide"
              aria-label={`${slideIndex + 1} of ${count}`}
              aria-hidden={slideIndex !== active}
              inert={slideIndex !== active}
              className={cn(
                "transition-[opacity,transform] duration-700 ease-out",
                slideIndex === active ? "relative opacity-100" : "pointer-events-none absolute inset-0 translate-y-3 opacity-0",
              )}
            >
              {slide.kind === "banner" ? <BannerSlide banner={slide.banner} /> : <EditSlide festival={festival} products={products} />}
            </div>
          ))}
        </div>

        {count > 1 && (
          <div className="mt-8 flex items-center gap-3">
            <button type="button" onClick={() => go(-1)} aria-label="Previous slide" className="flex size-10 items-center justify-center rounded-full border border-primary-foreground/25 hover:border-brass">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div className="flex gap-1.5">
              {slides.map((slide, slideIndex) => (
                <button
                  key={slideIndex}
                  type="button"
                  onClick={() => setIndex(slideIndex)}
                  aria-label={`Go to slide ${slideIndex + 1}`}
                  aria-current={slideIndex === active}
                  className={cn("h-1.5 rounded-full transition-all", slideIndex === active ? "w-8 bg-[#d9b679]" : "w-3 bg-primary-foreground/30 hover:bg-primary-foreground/60")}
                />
              ))}
            </div>
            <button type="button" onClick={() => go(1)} aria-label="Next slide" className="flex size-10 items-center justify-center rounded-full border border-primary-foreground/25 hover:border-brass">
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setUserPaused((value) => !value)}
              aria-label={userPaused ? "Play slides" : "Pause slides"}
              className="ml-1 flex size-10 items-center justify-center rounded-full text-primary-foreground/70 hover:text-primary-foreground"
            >
              {userPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/** The default slide: the festival's heading over real new pieces. */
function EditSlide({ festival, products }: { festival: Festival; products: Product[] }) {
  const { pieces } = newPieces(products, 4);
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="max-w-xl">
        <p className="text-[12px] font-bold uppercase tracking-[0.28em] text-[#d9b679]">{festival.eyebrow}</p>
        <p className="mt-3 font-serif text-[2.7rem] font-normal leading-[1.02] tracking-[-0.02em] sm:text-6xl xl:text-[4.6rem]" style={{ fontVariationSettings: '"SOFT" 80, "opsz" 144' }}>
          {festival.heading}
        </p>
        <p className="mt-5 max-w-md text-[17px] leading-relaxed text-primary-foreground/75">{festival.caption}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" className="gap-2 bg-[#f1e2c4] px-8 text-primary hover:bg-white">
            <Link href="/products?sort=newest">
              Shop new pieces <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-primary-foreground/30 bg-transparent px-8 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
            <Link href="/visit">Visit the shop</Link>
          </Button>
        </div>
      </div>

      {pieces.length > 0 && (
        <ul className="grid grid-cols-4 items-end gap-3 sm:gap-4">
          {pieces.map((product, index) => (
            <li key={product.id} className={cn(index % 2 ? "translate-y-0" : "-translate-y-6", pieces.length < 4 && "col-span-1")}>
              <Link href={`/products/${product.slug || product.id}`} className="group block" aria-label={`${product.name}, ${formatPrice(effectivePrice(product))}`}>
                <span className="relative block aspect-[3/4.4] overflow-hidden rounded-t-[999px] rounded-b-[10px] ring-[4px] ring-[#d9b679]/70 shadow-[0_0_40px_-6px_rgb(255_207_102/0.45)] transition-transform duration-500 group-hover:-translate-y-1.5">
                  <Image src={product.images[0]} alt="" fill sizes="(max-width: 640px) 25vw, 180px" className="object-cover" />
                </span>
                <span className="mt-2 block truncate text-center text-[12px] font-semibold text-primary-foreground/85">{formatPrice(effectivePrice(product))}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A slide the owner made in Admin → Banners. */
function BannerSlide({ banner }: { banner: Banner }) {
  const external = /^https?:\/\//.test(banner.link || "");
  return (
    <div className="relative overflow-hidden rounded-[24px] ring-1 ring-[#d9b679]/40">
      {banner.image ? (
        <Image src={banner.image} alt="" fill sizes="(max-width: 1280px) 100vw, 1200px" className="object-cover" />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#8e4337] to-[#3a1f17]" />
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#21130d]/85 via-[#21130d]/45 to-transparent" />
      <div className="relative flex min-h-[340px] max-w-xl flex-col justify-center p-7 sm:min-h-[420px] sm:p-12">
        <p className="font-serif text-4xl leading-tight sm:text-5xl">{banner.title}</p>
        {banner.subtitle && <p className="mt-4 text-[17px] text-primary-foreground/80">{banner.subtitle}</p>}
        {banner.code && (
          <p className="mt-5 w-fit rounded-full border border-dashed border-[#d9b679] px-4 py-1.5 text-sm font-bold tracking-[0.12em] text-[#f1e2c4]">
            Code {banner.code}
          </p>
        )}
        {banner.link && (
          <Button asChild size="lg" className="mt-7 w-fit gap-2 bg-[#f1e2c4] px-8 text-primary hover:bg-white">
            <Link href={banner.link} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              Shop now <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
}
