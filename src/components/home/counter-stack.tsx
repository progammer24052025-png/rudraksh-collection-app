"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

import Image from "@/components/store-image";
import { newPieces } from "@/lib/new-pieces";
import { effectivePrice, formatPrice, type Product } from "@/lib/store-data";
import { useStore } from "@/lib/store-context";
import { cn } from "@/lib/utils";

/**
 * Option C — "Today at the counter": this week's new pieces as a stack of
 * cards on the shop's wooden counter, flicked through like the owner laying
 * them out for you, beside the owner's own note (Admin → Settings). With no
 * note saved, no quote is shown — nothing is put in the owner's mouth.
 */
export function CounterStack({ products }: { products: Product[] }) {
  const store = useStore();
  const { pieces, fresh, freshCount } = newPieces(products, 8);
  const [top, setTop] = useState(0);
  const [direction, setDirection] = useState(1);
  const dragged = useRef(false);
  const router = useRouter();
  const reduce = useReducedMotion();
  const note = store.counterNote?.trim();

  if (pieces.length < 2) return null;

  const count = pieces.length;
  const move = (step: number) => {
    setDirection(step);
    setTop((value) => (value + step + count) % count);
  };
  const visible = [0, 1, 2].map((offset) => pieces[(top + offset) % count]);
  const current = pieces[top];

  return (
    <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6 lg:px-8" aria-roledescription="carousel" aria-label="Today at the counter">
      <div className="boutique-wall paper-grain relative overflow-hidden rounded-[28px] px-5 pb-0 pt-10 ring-1 ring-[#7a5c2e]/15 sm:px-10 lg:grid lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-10 lg:pt-12">
        <div className="relative z-10 pb-8 lg:pb-16">
          <p className="eyebrow eyebrow-start">Today at the counter</p>
          <h2 className="mt-3 font-serif text-3xl font-medium sm:text-[2.6rem]">{fresh ? "Just in this week" : "Latest at the counter"}</h2>
          <p className="mt-3 max-w-md text-muted-foreground">
            {fresh
              ? `${freshCount} new ${freshCount === 1 ? "piece" : "pieces"} laid out for you. Swipe through them the way you would at the shop.`
              : "Our newest pieces, laid out for you. Swipe through them the way you would at the shop."}
          </p>

          {note && (
            <figure className="relative mt-7 max-w-md rotate-[-1.2deg] rounded-[6px] bg-[#fffaf0] px-6 pb-5 pt-6 shadow-[0_14px_26px_-18px_rgb(58_31_23/0.6)] ring-1 ring-[#7a5c2e]/15">
              <span aria-hidden className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 rotate-[2deg] bg-[#e8d9b8]/80" />
              <blockquote className="font-serif text-[1.35rem] italic leading-snug text-primary">“{note}”</blockquote>
              <figcaption className="mt-3 text-[12px] font-bold uppercase tracking-[0.2em] text-brass-ink">— {store.name}</figcaption>
            </figure>
          )}

          <div className="mt-7 flex items-center gap-3">
            <button type="button" onClick={() => move(-1)} aria-label="Previous piece" className="flex size-11 items-center justify-center rounded-full border border-border bg-card transition-colors hover:border-brass">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Next piece" className="flex size-11 items-center justify-center rounded-full border border-border bg-card transition-colors hover:border-brass">
              <ArrowRight className="h-4 w-4" />
            </button>
            <span className="text-sm tabular-nums text-muted-foreground" aria-live="polite">
              {top + 1} / {count}
            </span>
            <Link href="/products?sort=newest" className="ml-auto text-sm font-semibold text-bead hover:underline">
              See all new
            </Link>
          </div>
        </div>

        {/* The counter and the stack on it. */}
        <div className="relative h-[430px] sm:h-[470px]">
          <div
            className="relative mx-auto mt-4 h-[350px] w-[240px] sm:h-[390px] sm:w-[270px]"
            tabIndex={0}
            role="group"
            aria-label={`${current.name}, ${formatPrice(effectivePrice(current))}. Use the arrow keys for the next piece.`}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") move(1);
              if (event.key === "ArrowLeft") move(-1);
              if (event.key === "Enter") router.push(`/products/${current.slug || current.id}`);
            }}
          >
            {visible
              .slice()
              .reverse()
              .map((product, reversed) => {
                const depth = 2 - reversed;
                if (depth > 0) {
                  return (
                    <div
                      key={`${product.id}-${depth}`}
                      aria-hidden
                      className="absolute inset-0 overflow-hidden rounded-[18px] bg-card shadow-[0_18px_30px_-22px_rgb(58_31_23/0.7)] ring-1 ring-border transition-transform duration-500"
                      style={{ transform: `translate(${depth === 1 ? 26 : -24}px, ${-depth * 8}px) rotate(${depth === 1 ? 7 : -8}deg) scale(${1 - depth * 0.03})` }}
                    >
                      <Image src={product.images[0]} alt="" fill sizes="280px" className="object-cover opacity-90" />
                    </div>
                  );
                }
                return null;
              })}
            <AnimatePresence initial={false} custom={direction}>
              <motion.div
                key={current.id}
                custom={direction}
                className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
                drag={reduce ? false : "x"}
                dragSnapToOrigin
                dragElastic={0.6}
                onDragStart={() => (dragged.current = true)}
                onDragEnd={(_, info) => {
                  if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500) move(info.offset.x < 0 ? 1 : -1);
                  window.setTimeout(() => (dragged.current = false), 0);
                }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, rotate: direction > 0 ? 3 : -3 }}
                animate={{ opacity: 1, y: 0, rotate: -1, x: 0 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: direction > 0 ? -260 : 260, rotate: direction > 0 ? -14 : 14, transition: { duration: 0.35 } }}
                transition={{ type: "spring", stiffness: 260, damping: 26 }}
              >
                <Link
                  href={`/products/${current.slug || current.id}`}
                  draggable={false}
                  onClick={(event) => dragged.current && event.preventDefault()}
                  tabIndex={-1}
                  className="block h-full overflow-hidden rounded-[18px] bg-card shadow-[0_28px_40px_-24px_rgb(58_31_23/0.75)] ring-1 ring-border"
                >
                  <span className="relative block h-[76%] bg-muted">
                    <Image src={current.images[0]} alt="" fill sizes="280px" draggable={false} className="pointer-events-none object-cover" />
                    {current.is_new && (
                      <span className="absolute left-3 top-3 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-bead">New in</span>
                    )}
                  </span>
                  <span className="flex h-[24%] flex-col justify-center px-4">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-brass-ink">{current.brand_name || current.category_name}</span>
                    <span className="mt-0.5 line-clamp-1 text-[15px] font-semibold">{current.name}</span>
                    <span className="mt-0.5 flex items-baseline gap-2">
                      <span className="font-bold">{formatPrice(effectivePrice(current))}</span>
                      {effectivePrice(current) < current.price && <span className="text-xs text-muted-foreground line-through">{formatPrice(current.price)}</span>}
                    </span>
                  </span>
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
          {/* The wooden counter top the cards are laid on. */}
          <div
            aria-hidden
            className="absolute inset-x-[-40px] bottom-0 flex h-14 items-center justify-center border-t-[6px] border-[#a37b52]"
            style={{ background: "linear-gradient(100deg, #6a4429, #85593a 40%, #6a4429 70%, #7a5134)" }}
          >
            <span className={cn("text-[11px] font-bold uppercase tracking-[0.24em] text-[#f1e2c4]/80", reduce && "hidden")}>Swipe the top card</span>
          </div>
        </div>
      </div>
    </section>
  );
}
