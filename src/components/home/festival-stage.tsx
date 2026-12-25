"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";

import Image from "@/components/store-image";
import { FestivalDecor } from "@/components/ui/festival-decor";
import { Kite } from "@/components/festival-sky";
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

  const sky = festival.id === "uttarayan";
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
      className={cn("relative overflow-hidden text-primary-foreground", !sky && "bg-primary")}
      // Uttarayan is a daytime festival on the terrace: a light sky, so the stage's text turns dark.
      style={sky ? ({ "--primary-foreground": "#211A16", background: "linear-gradient(180deg, #bcdcf3 0%, #d8ebf8 45%, #f3e7d3 100%)" } as React.CSSProperties) : undefined}
    >
      {sky && <TerraceSky />}
      {/* Night sky behind the stage, warmed from the top like a lit pandal. */}
      <div aria-hidden className={cn("absolute inset-0", sky && "hidden")} style={{ background: "radial-gradient(80% 70% at 50% 0%, rgb(176 141 87 / 0.35), transparent 70%), radial-gradient(60% 60% at 85% 100%, rgb(142 67 55 / 0.45), transparent 70%)" }} />
      {!sky && (
        <div aria-hidden className="absolute inset-0 isolate opacity-60">
          <FestivalDecor id={festival.id} layer="wall" width={width} railY={18} />
        </div>
      )}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24">
        {!sky && <span className="absolute inset-x-0 top-[18px] h-px bg-[#d9b679]/40" />}
        <FestivalDecor id={festival.id} layer="rail" width={width} railY={18} />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-14 pt-32 sm:px-6 lg:flex lg:min-h-[78vh] lg:flex-col lg:justify-center lg:px-8 lg:pt-36">
        {/* The page's one heading names the shop, what it sells and where. */}
        <h1 className={cn("eyebrow eyebrow-start mb-5 !tracking-[0.22em]", sky ? "!text-[#7a5c2e]" : "!text-[#d9b679]")}>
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
        <p className={cn("text-[12px] font-bold uppercase tracking-[0.28em]", festival.id === "uttarayan" ? "text-bead" : "text-[#d9b679]")}>{festival.eyebrow}</p>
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

/**
 * Uttarayan's backdrop: the winter sun, a few soft clouds, and Vadodara's
 * rooftop terraces along the bottom, with a firki left on a parapet.
 */
function TerraceSky() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {/* Kites keep to the open sky on the right, clear of the words. */}
      <span className="festive-kite absolute right-[6%] top-[7%] sm:right-[30%] sm:top-[10%]">
        <Kite size={44} body="#E11D48" half="#FDE047" tail="#16A34A" manja />
      </span>
      <span className="festive-kite absolute right-[22%] top-[3%] hidden sm:block" style={{ animationDelay: "-2.5s" }}>
        <Kite size={34} body="#2563EB" half="#F97316" tail="#E11D48" manja />
      </span>
      <span className="festive-kite absolute right-[4%] top-[30%] hidden lg:block" style={{ animationDelay: "-5s" }}>
        <Kite size={28} body="#16A34A" half="#FDE047" tail="#7C3AED" manja />
      </span>
      <div className="absolute right-[10%] top-[16%] size-28 rounded-full bg-[#fff3c4] shadow-[0_0_80px_30px_rgb(255_236_170/0.7)] sm:size-36" />
      <div className="absolute left-[30%] top-[22%] h-8 w-40 rounded-full bg-white/70 blur-md" />
      <div className="absolute left-[60%] top-[34%] h-6 w-28 rounded-full bg-white/60 blur-md" />
      <svg className="absolute inset-x-0 bottom-0 h-[120px] w-full sm:h-[150px]" viewBox="0 0 1200 150" preserveAspectRatio="none">
        <path
          d="M0 150 V96 H70 V84 H150 V100 H210 V70 H236 V58 H262 V70 H300 V92 H380 V78 H460 V104 H520 V66 H600 V88 H640 V60 H660 V48 H700 V60 H730 V94 H820 V80 H900 V100 H960 V72 H1040 V90 H1100 V64 H1130 V52 H1160 V64 H1200 V150 Z"
          fill="#e6d3b5"
        />
        <path d="M0 150 V118 H120 V110 H260 V122 H420 V112 H560 V124 H700 V114 H880 V120 H1040 V108 H1200 V150 Z" fill="#d7bf9b" />
        <g transform="translate(250 50)">
          <rect x="-6" y="0" width="12" height="8" rx="1.5" fill="#8E4337" />
          <rect x="-9" y="-2" width="18" height="2.5" rx="1" fill="#7a5c2e" />
          <rect x="-9" y="7.5" width="18" height="2.5" rx="1" fill="#7a5c2e" />
          <path d="M6 3 C 60 -40, 140 -90, 210 -130" fill="none" stroke="#8E4337" strokeOpacity="0.55" strokeWidth="0.8" />
        </g>
      </svg>
    </div>
  );
}
