"use client";

import Link from "next/link";
import { ArrowRight, RotateCcw, Shield, Truck } from "lucide-react";

import Image from "@/components/store-image";
import { BrandSeal } from "@/components/kit/brand-mark";
import { Button } from "@/components/ui/button";
import { newPieces } from "@/lib/new-pieces";
import { effectivePrice, formatPrice, type Product } from "@/lib/store-data";
import { useStore } from "@/lib/store-context";
import { useShopStatus } from "@/lib/use-shop-status";
import { cn } from "@/lib/utils";

const WOOD = "linear-gradient(100deg, #5b3a22 0%, #7a5134 22%, #6a4429 40%, #85593a 58%, #61402a 78%, #5b3a22 100%)";

/**
 * Option A — the top of the home page is the shop itself: a striped awning,
 * the signboard, and a lit glass window where today's new pieces stand with
 * their price tags. The display is picked from live stock, so it changes on
 * its own as pieces are added; tapping a piece opens it.
 */
export function ShopWindow({ products, loading }: { products: Product[]; loading: boolean }) {
  const store = useStore();
  const { pieces, fresh } = newPieces(products, 3);

  return (
    <section data-hero-scale className="boutique-wall relative overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-background" />
      <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:min-h-[80vh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14 lg:px-8 lg:pb-20">
        <div className="max-w-xl">
          {/* The page's one heading names the shop, what it sells and where, so
              searches for the shop's name or "clothing store Vadodara" match it. */}
          <h1 data-reveal className="eyebrow eyebrow-start mb-6 !tracking-[0.22em]">
            {store.name} — Clothing for Men, Women &amp; Kids in {store.city}
          </h1>
          <p
            data-reveal
            className="font-serif text-[2.7rem] font-normal leading-[1.02] tracking-[-0.02em] sm:text-6xl xl:text-[4.6rem]"
            style={{ fontVariationSettings: '"SOFT" 80, "opsz" 144' }}
          >
            Everyday Style.
            <br />
            <em className="font-light text-bead">For the Whole Family.</em>
          </p>
          <p data-reveal className="mt-6 max-w-lg text-[17px] leading-relaxed text-muted-foreground">
            Comfortable everyday clothes and festive ethnic wear for men, women and kids — chosen with care, at fair prices.
          </p>
          <div data-reveal className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="gap-2 px-8">
              <Link href="/products">
                Explore the Collection <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="px-8">
              <Link href="/visit">Visit the shop</Link>
            </Button>
          </div>
          <ul data-reveal className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-semibold text-foreground/75">
            <li className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-brass-ink" /> Free shipping over ₹{store.freeShippingThreshold}
            </li>
            {store.codAvailable && (
              <li className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-brass-ink" /> Cash on delivery
              </li>
            )}
            <li className="flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-brass-ink" /> {store.returnWindowDays}-day returns
            </li>
          </ul>
        </div>

        <Shopfront pieces={pieces} loading={loading} fresh={fresh} />
      </div>
    </section>
  );
}

function Shopfront({ pieces, loading, fresh }: { pieces: Product[]; loading: boolean; fresh: boolean }) {
  const status = useShopStatus();
  const store = useStore();

  return (
    <figure data-reveal className="mx-auto w-full max-w-[600px]">
      {/* Signboard. */}
      <div className="relative mx-[4%] flex items-center justify-center gap-3 rounded-t-[14px] px-5 py-3 shadow-[inset_0_-6px_12px_rgb(0_0_0/0.25)]" style={{ background: WOOD }}>
        <span aria-hidden className="absolute inset-1.5 rounded-[10px] border border-[#d9b679]/40" />
        <BrandSeal size={30} onDark className="relative shrink-0" />
        <span className="relative flex flex-col leading-none">
          <span className="font-serif text-xl text-[#f6efe4] sm:text-2xl">{store.name}</span>
          <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.34em] text-[#d9b679]">Men · Women · Kids</span>
        </span>
      </div>

      {/* Striped awning with a scalloped edge. */}
      <div aria-hidden className="relative -mt-px">
        <div
          className="h-9 sm:h-11"
          style={{
            background: "repeating-linear-gradient(90deg, #8e4337 0 28px, #f6efe4 28px 56px)",
            WebkitMaskImage: "radial-gradient(circle at 14px 0, #000 14px, transparent 14.5px), linear-gradient(#000, #000)",
            WebkitMaskSize: "28px 100%, 100% calc(100% - 12px)",
            WebkitMaskRepeat: "repeat-x, no-repeat",
            WebkitMaskPosition: "0 100%, 0 0",
            maskImage: "radial-gradient(circle at 14px 0, #000 14px, transparent 14.5px), linear-gradient(#000, #000)",
            maskSize: "28px 14px, 100% calc(100% - 12px)",
            maskRepeat: "repeat-x, no-repeat",
            maskPosition: "0 100%, 0 0",
            filter: "drop-shadow(0 8px 6px rgb(58 31 23 / 0.28))",
          }}
        />
      </div>

      {/* The front: window and door in a wooden frame. */}
      <div className="relative mt-1 flex gap-2.5 rounded-b-[10px] p-2.5 shadow-[0_40px_60px_-34px_rgb(33_20_12/0.7)]" style={{ background: WOOD }}>
        <div className="relative min-w-0 flex-1 overflow-hidden rounded-[6px] bg-[#fbf3e6] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.25),inset_0_10px_30px_rgb(58_31_23/0.25)]">
          {/* Warm light from the top of the window. */}
          <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(70% 55% at 50% 0%, rgb(255 233 190 / 0.9), transparent 70%), linear-gradient(to bottom, #f9eedc, #efdcc0)" }} />
          <div aria-hidden className="absolute inset-x-[8%] top-0 h-1.5 rounded-b-full bg-[#d9b679]/70" />

          <ul className="relative flex h-[300px] items-end justify-center gap-[4%] px-[5%] pb-7 sm:h-[360px]">
            {loading && pieces.length === 0
              ? [0, 1, 2].map((index) => <li key={index} className={cn("w-[28%] animate-pulse rounded-t-[60px] bg-[#e9d8bd]", index === 1 ? "h-[78%]" : "h-[64%]")} />)
              : pieces.map((product, index) => <WindowPiece key={product.id} product={product} centre={index === 1 || pieces.length === 1} index={index} />)}
            {!loading && pieces.length === 0 && (
              <li className="self-center text-center font-serif text-lg text-foreground/60">New pieces arrive soon.</li>
            )}
          </ul>

          {/* Display plinth, and the glass itself catching the light. */}
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-7 border-t border-[#c9ad83] bg-gradient-to-b from-[#e8d5b5] to-[#d6bd95]" />
          <div aria-hidden className="pointer-events-none absolute -inset-y-4 left-[12%] w-16 -skew-x-[18deg] bg-gradient-to-r from-white/0 via-white/35 to-white/0" />
          <div aria-hidden className="pointer-events-none absolute -inset-y-4 left-[22%] w-5 -skew-x-[18deg] bg-white/20" />
        </div>

        {/* The door, with the shop's open sign when hours are saved. */}
        <Link
          href="/visit"
          aria-label={status ? `Visit the shop: ${status.label}` : "Visit the shop"}
          className="group relative hidden w-[20%] shrink-0 overflow-hidden rounded-[6px] bg-[#f3e6d0] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.25)] sm:block"
        >
          <span aria-hidden className="absolute inset-2 rounded-[4px] bg-gradient-to-br from-white/50 to-transparent ring-1 ring-[#7a5134]/30" />
          <span aria-hidden className="absolute left-2 top-1/2 h-12 w-2 -translate-y-1/2 rounded-full shadow" style={{ background: "linear-gradient(to bottom, #f6e7c4, #b08d57 50%, #5e4522)" }} />
          {status && (
            <span className="absolute left-1/2 top-[18%] flex -translate-x-1/2 flex-col items-center">
              <span aria-hidden className="h-4 w-8 rounded-t-full border-2 border-b-0 border-[#7a5134]" />
              <span
                className={cn(
                  "festive-sway -mt-px whitespace-nowrap rounded-[4px] px-2 py-1 text-[11px] font-bold uppercase tracking-[0.14em] shadow-md",
                  status.open ? "bg-[#2f6b3c] text-white" : "bg-[#8e4337] text-white",
                )}
              >
                {status.open ? "Open" : "Closed"}
              </span>
            </span>
          )}
          <span className="absolute inset-x-1 bottom-3 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-[#7a5134] group-hover:text-bead">Come in</span>
        </Link>
      </div>

      {/* Step in front of the shop. */}
      <div aria-hidden className="mx-[2%] h-3 rounded-b-md bg-gradient-to-b from-[#cdb894] to-[#b9a07a]" />

      <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted-foreground">
        <span>
          <span className="font-semibold text-foreground">{fresh ? "Just in, in the window today." : "In the window today."}</span> Tap a piece to see it.
        </span>
        {status && (
          <span className="flex items-center gap-1.5 sm:hidden">
            <span className={cn("size-2 rounded-full", status.open ? "bg-[#3fa35a]" : "bg-[#d7a35a]")} />
            {status.label}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

function WindowPiece({ product, centre, index }: { product: Product; centre: boolean; index: number }) {
  const cutout = product.image_cutout;
  const price = formatPrice(effectivePrice(product));
  return (
    <li className={cn("relative w-[30%]", centre ? "z-10 h-[86%]" : "h-[70%]")}>
      <Link href={`/products/${product.slug || product.id}`} className="group relative block h-full" aria-label={`${product.name}, ${price}`}>
        {cutout ? (
          <>
            {/* A clean cut-out stands on a dress-form pole. */}
            <span aria-hidden className="absolute bottom-0 left-1/2 h-[18%] w-[3px] -translate-x-1/2 bg-[#7a5c2e]" />
            <span aria-hidden className="absolute bottom-0 left-1/2 h-1.5 w-[46%] -translate-x-1/2 rounded-full bg-[#7a5c2e]" />
            <span className="absolute inset-x-0 bottom-[14%] top-0">
              <Image src={cutout} alt="" fill unoptimized sizes="200px" className="object-contain object-bottom drop-shadow-[0_14px_14px_rgb(58_31_23/0.3)] transition-transform duration-500 group-hover:-translate-y-1" />
            </span>
          </>
        ) : (
          // A photo stands in an arched display frame on two brass feet.
          <span className="absolute inset-x-0 bottom-2 top-0 block overflow-hidden rounded-t-[999px] rounded-b-[6px] bg-white shadow-[0_18px_24px_-14px_rgb(58_31_23/0.55)] ring-[5px] ring-[#fbf8f3] transition-transform duration-500 group-hover:-translate-y-1.5">
            <Image src={product.images[0]} alt="" fill sizes="(max-width: 640px) 30vw, 200px" className="object-cover" />
          </span>
        )}
        {!cutout && (
          <>
            <span aria-hidden className="absolute bottom-0 left-[22%] h-2.5 w-1 rounded-b bg-[#b08d57]" />
            <span aria-hidden className="absolute bottom-0 right-[22%] h-2.5 w-1 rounded-b bg-[#b08d57]" />
          </>
        )}
        {/* Price tag on a string. */}
        <span
          className={cn("absolute -right-1 top-[16%] origin-top transition-transform duration-500 group-hover:rotate-[-4deg]", index % 2 ? "rotate-[5deg]" : "rotate-[-7deg]")}
          aria-hidden
        >
          <span className="mx-auto block h-3 w-px bg-[#7a5c2e]" />
          <span className="block rounded-[3px] rounded-t-[8px] bg-[#f1e2c4] px-2 py-1 text-[11px] font-bold tabular-nums text-primary shadow-[0_4px_8px_-4px_rgb(58_31_23/0.6)] ring-1 ring-[#7a5c2e]/25">
            {price}
          </span>
        </span>
      </Link>
    </li>
  );
}
