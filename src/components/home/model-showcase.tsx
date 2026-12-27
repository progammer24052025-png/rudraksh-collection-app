"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";

import Image from "@/components/store-image";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { effectivePrice, formatPrice, type Product } from "@/lib/store-data";
import type { LookPhoto } from "@/lib/types";

type Look = LookPhoto & { pieces: Product[] };

/**
 * "Worn by real people": the shop's own model photos, large and tall, in a
 * row you swipe (or step through with the arrows on a computer). Tapping a
 * photo opens "Shop the look" with every piece the model has on.
 * Hidden until the owner adds a photo in Admin → Model photos.
 */
export function ModelShowcase({ looks, products }: { looks: LookPhoto[]; products: Product[] }) {
  const reduce = useReducedMotion();
  const row = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<Look | null>(null);

  const ready = useMemo<Look[]>(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    return looks
      .filter((look) => look.active !== false && look.image)
      .map((look) => ({ ...look, pieces: look.product_ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p)) }))
      .filter((look) => look.pieces.length > 0);
  }, [looks, products]);

  if (!ready.length) return null;

  const step = (by: number) => {
    const el = row.current;
    if (!el) return;
    const card = el.querySelector("li");
    const width = card ? card.getBoundingClientRect().width + 20 : el.clientWidth * 0.8;
    el.scrollBy({ left: by * width, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8" aria-labelledby="looks-heading">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brass-ink">Our clothes, on real people</p>
          <h2 id="looks-heading" className="mt-2 font-serif text-3xl font-medium sm:text-4xl">Worn by real people</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">Tap a look to see every piece in it, and shop it in your size.</p>
        </div>
        {ready.length > 1 && (
          <div className="hidden shrink-0 gap-2 sm:flex">
            <button type="button" onClick={() => step(-1)} aria-label="Earlier looks" className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card transition-colors hover:border-brass hover:bg-accent">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label="More looks" className="grid h-11 w-11 place-items-center rounded-full border border-border bg-card transition-colors hover:border-brass hover:bg-accent">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      <ul
        ref={row}
        className="hide-scrollbar -mx-4 mt-6 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-4 px-4 pb-4 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-8 lg:scroll-px-8 lg:px-8"
      >
        {ready.map((look, index) => {
          const total = look.pieces.reduce((sum, piece) => sum + effectivePrice(piece), 0);
          return (
            <motion.li
              key={look.id}
              initial={reduce ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6, delay: Math.min(index * 0.08, 0.32), ease: [0.22, 1, 0.36, 1] }}
              className="w-[78vw] max-w-[340px] shrink-0 snap-start sm:w-[300px]"
            >
              <button
                type="button"
                onClick={() => setOpen(look)}
                className="group relative block aspect-[3/4] w-full overflow-hidden rounded-[28px] bg-muted text-left shadow-[var(--shadow-soft)] ring-1 ring-black/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brass"
                aria-label={`Shop the look: ${look.pieces.map((piece) => piece.name).join(", ")}`}
              >
                <Image
                  src={look.image}
                  alt={look.caption || `Model wearing ${look.pieces.map((piece) => piece.name).join(" and ")}`}
                  fill
                  sizes="(max-width: 640px) 78vw, 300px"
                  className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.05]"
                />
                <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
                  <span className="min-w-0">
                    {look.caption && <span className="block truncate font-serif text-lg leading-tight">{look.caption}</span>}
                    <span className="mt-0.5 block truncate text-xs text-white/80">
                      {look.pieces.length === 1 ? look.pieces[0].name : `${look.pieces.length} pieces · ${formatPrice(total)}`}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-sm transition-transform group-hover:-translate-y-0.5">
                    <ShoppingBag className="h-3.5 w-3.5" /> Shop
                  </span>
                </span>
              </button>
            </motion.li>
          );
        })}
      </ul>

      <Dialog open={Boolean(open)} onOpenChange={(value) => !value && setOpen(null)}>
        <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto p-0 sm:max-w-3xl sm:rounded-[28px]">
          {open && (
            <div className="grid sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="relative aspect-[3/4] bg-muted sm:aspect-auto sm:min-h-[520px]">
                <Image src={open.image} alt={open.caption || "Model photo"} fill sizes="(max-width: 640px) 100vw, 380px" className="object-cover" />
              </div>
              <div className="flex flex-col p-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brass-ink">Shop the look</p>
                <DialogTitle className="mt-2 font-serif text-2xl font-medium">{open.caption || "Everything in this photo"}</DialogTitle>
                <DialogDescription className="mt-1 text-sm text-muted-foreground">
                  {open.pieces.length === 1 ? "The piece the model is wearing." : `The ${open.pieces.length} pieces the model is wearing.`}
                </DialogDescription>
                <ul className="mt-5 space-y-3">
                  {open.pieces.map((piece) => {
                    const price = effectivePrice(piece);
                    return (
                      <li key={piece.id}>
                        <Link
                          href={`/products/${piece.slug}`}
                          onClick={() => setOpen(null)}
                          className="group flex items-center gap-3 rounded-2xl border border-border bg-card p-2.5 transition-colors hover:border-brass hover:bg-accent"
                        >
                          <span className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                            {piece.images[0] ? <Image src={piece.images[0]} alt="" fill sizes="64px" className="object-cover" /> : null}
                          </span>
                          <span className="min-w-0 flex-1">
                            {piece.brand_name && <span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-brass-ink">{piece.brand_name}</span>}
                            <span className="line-clamp-2 block font-medium leading-snug">{piece.name}</span>
                            <span className="mt-0.5 flex items-baseline gap-2 text-sm">
                              <span className="font-semibold">{formatPrice(price)}</span>
                              {piece.price > price && <span className="text-xs text-muted-foreground line-through">{formatPrice(piece.price)}</span>}
                              {piece.stock <= 0 && <span className="text-xs text-muted-foreground">Sold out</span>}
                            </span>
                          </span>
                          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-auto pt-6 text-xs text-muted-foreground">Open a piece to choose its size and colour.</p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
