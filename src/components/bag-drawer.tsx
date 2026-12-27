"use client";

import { coverFor } from "@/lib/colour-photos";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";

import Image from "@/components/store-image";
import { FreeShippingBar } from "@/components/free-shipping-bar";
import { BrandSeal } from "@/components/kit/brand-mark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/lib/cart-context";
import type { CartItem } from "@/lib/types";
import { addPerson, assignLine, pruneLines, sizeGroupFor, useFamily } from "@/lib/family";
import { maxQuantity } from "@/lib/merch";
import { effectivePrice, fetchProducts, formatPrice } from "@/lib/store-data";
import { useStore } from "@/lib/store-context";
import { useFestival } from "@/lib/festivals";
import { Kite } from "@/components/festival-sky";

/** Matte ivory shop paper, a little darker where the bag folds round its sides. */
const PAPER =
  "linear-gradient(90deg, rgb(122 92 46 / 0.16), transparent 7%, transparent 93%, rgb(122 92 46 / 0.16)), linear-gradient(180deg, #f7efe2, #efe3cf)";
/** Soft creases in the tissue paper the pieces are wrapped in. */
const TISSUE =
  "repeating-linear-gradient(115deg, rgb(255 255 255 / 0.0) 0 22px, rgb(255 255 255 / 0.55) 23px 25px, rgb(255 255 255 / 0) 26px 48px), linear-gradient(180deg, #fffdf8, #fbf5ea)";
/** The receipt's torn top edge. */
const TEAR =
  "conic-gradient(from -45deg at bottom, #000 90deg, transparent 0) top / 12px 7px repeat-x, linear-gradient(#000, #000) 0 7px / 100% calc(100% - 7px) no-repeat";

/**
 * The bag, drawn as the shop's own paper carrier bag: rope handles, a printed
 * fold at the top, the pieces wrapped in tissue inside, and the total on a
 * counter receipt tucked under it. It slides in after "Add to cart" (the piece
 * drops in through the bag's mouth) and from the bag in the header, so
 * shoppers see what they have, change quantities and check out without
 * leaving the page.
 */
export function BagDrawer() {
  const { items, bagOpen, getProduct, setProducts, getCartTotal, getCartCount, closeBag, isHydrated } = useCart();
  const uttarayan = useFestival()?.id === "uttarayan";
  const store = useStore();
  const loading = useRef(false);

  // The bag can hold pieces this page never loaded; fetch the catalogue once when needed.
  const missing = items.some((item) => !getProduct(item.productId));
  useEffect(() => {
    if (!bagOpen || !missing || loading.current) return;
    loading.current = true;
    fetchProducts()
      .then((result) => setProducts(result.products))
      .catch(() => {})
      .finally(() => {
        loading.current = false;
      });
  }, [bagOpen, missing, setProducts]);

  const count = getCartCount();
  const subtotal = getCartTotal();
  const empty = items.length === 0;
  const family = useFamily();

  // Forget pocket marks for pieces that have left the bag.
  const lineKeys = items.map((item) => `${item.productId}|${item.size}|${item.color}`).join(",");
  useEffect(() => {
    if (isHydrated) pruneLines(lineKeys ? lineKeys.split(",") : []);
  }, [isHydrated, lineKeys]);

  // One pocket per family member, in the order they were added; unmarked pieces last.
  const lineTotal = (item: CartItem) => {
    const product = getProduct(item.productId);
    return product ? effectivePrice(product) * item.quantity : 0;
  };
  const known = (id: string | undefined) => Boolean(id && family.people.some((person) => person.id === id));
  const marked = items.map((item, index) => ({ item, index, person: family.lines[`${item.productId}|${item.size}|${item.color}`] }));
  const showPockets = marked.some((line) => known(line.person));
  const pockets = showPockets
    ? [
        ...family.people.map((person) => ({ id: person.id, title: `${person.name}'s pocket`, name: person.name, lines: marked.filter((line) => line.person === person.id) })),
        { id: "none", title: "Not marked yet", name: "Not marked", lines: marked.filter((line) => !known(line.person)) },
      ]
        .filter((pocket) => pocket.lines.length)
        .map((pocket) => ({ ...pocket, total: pocket.lines.reduce((sum, line) => sum + lineTotal(line.item), 0) }))
    : [{ id: "all", title: "Your pieces", name: "", lines: marked, total: subtotal }];

  return (
    <Sheet open={bagOpen} onOpenChange={(open) => !open && closeBag()}>
      <SheetContent
        side="right"
        className="boutique-wall flex w-full flex-col gap-0 overflow-hidden border-l-0 p-0 sm:max-w-[440px] [&>button:last-child]:hidden"
      >
        <SheetDescription className="sr-only">
          {empty ? "Your bag is empty." : `${count} ${count === 1 ? "piece" : "pieces"} in your bag, ${formatPrice(subtotal)}.`}
        </SheetDescription>
        <Button variant="ghost" size="icon" onClick={closeBag} aria-label="Close bag" className="absolute right-3 top-3 z-20 bg-card/70 backdrop-blur">
          <X className="h-5 w-5" />
        </Button>

        <div className="flex min-h-0 flex-1 flex-col px-5 pb-4 pt-4 sm:px-7">
          <Handles />

          {/* The bag itself. */}
          <div
            data-bag-body
            className="paper-grain relative -mt-px flex min-h-0 flex-1 flex-col rounded-b-[18px] rounded-t-[3px] shadow-[0_30px_50px_-28px_rgb(58_31_23/0.55),0_2px_0_rgb(122_92_46/0.12)]"
            style={{ background: PAPER }}
          >
            {/* Folded top hem with the eyelets the handles go through, and the shop's print. */}
            <div data-bag-mouth className="relative flex h-[74px] shrink-0 items-center justify-center gap-2.5 border-b border-dashed border-[#7a5c2e]/25 bg-[linear-gradient(180deg,rgb(122_92_46/0.10),transparent_70%)]">
              <Eyelet className="-translate-x-[56.5px]" />
              <Eyelet className="translate-x-[47.5px]" />
              <Gussets />
              {uttarayan && (
                <>
                  {/* A kite tied to the bag, and the counter's festival stamp. */}
                  <span aria-hidden className="festive-sway absolute -left-3 top-3 origin-top-right -rotate-12">
                    <Kite size={22} body="#E11D48" half="#FDE047" tail="#16A34A" />
                  </span>
                  <span className="absolute right-3 top-2.5 hidden size-[52px] sm:flex rotate-[10deg] flex-col items-center justify-center rounded-full border-2 border-double border-[#2563eb]/60 text-center text-[7.5px] font-extrabold uppercase leading-tight tracking-[0.08em] text-[#2563eb]/80">
                    Happy
                    <br />
                    Uttarayan
                  </span>
                </>
              )}
              <BrandSeal size={30} className="relative top-1" />
              <div className="relative top-1 leading-none">
                <SheetTitle className="font-serif text-[1.15rem] font-medium tracking-[-0.02em] text-primary">Rudraksh Collection</SheetTitle>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-brass-ink">
                  {empty ? "Your bag" : `Your bag · ${count} ${count === 1 ? "piece" : "pieces"}`}
                </p>
              </div>
            </div>

            {empty ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                <p className="font-serif text-xl text-primary">Nothing in here yet</p>
                <p className="max-w-[16rem] text-sm text-muted-foreground">Pieces you add drop into this bag, wrapped and ready.</p>
                <Button asChild onClick={closeBag}>
                  <Link href="/products">Start shopping</Link>
                </Button>
              </div>
            ) : (
              // Looking into the bag: tissue paper, with each piece folded into it.
              <div className="relative mx-3 mb-3 mt-2 min-h-0 flex-1 overflow-hidden rounded-[12px] shadow-[inset_0_10px_18px_-12px_rgb(58_31_23/0.35)]" style={{ background: TISSUE }}>
                <div className="h-full space-y-3 overflow-y-auto p-3">
                  {pockets.map((pocket) => (
                    <section key={pocket.id} aria-label={pocket.title}>
                      {showPockets ? (
                        <div className="mb-1.5 flex items-center justify-between px-1">
                          <p className="font-serif text-[15px] text-primary">{pocket.title}</p>
                          <p className="text-[11px] font-semibold text-brass-ink">{formatPrice(pocket.total)}</p>
                        </div>
                      ) : null}
                      <ul className="space-y-2.5">
                        {pocket.lines.map(({ item, index }) => (
                          <BagLine key={`${item.productId}|${item.size}|${item.color}`} item={item} index={index} />
                        ))}
                      </ul>
                    </section>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* The counter receipt, tucked under the bag. */}
          {!empty && (
            <div className="relative z-10 -mt-3 mx-2 rotate-[-0.6deg] bg-[#fffdf9] px-4 pb-4 pt-5 shadow-[0_14px_30px_-18px_rgb(58_31_23/0.6)]" style={{ WebkitMask: TEAR, mask: TEAR }}>
              <div className="flex items-center justify-between border-b border-dashed border-[#7a5c2e]/30 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-brass-ink">
                <span>Counter slip</span>
                <span>{count} {count === 1 ? "pc" : "pcs"}</span>
              </div>
              {showPockets ? (
                <ul className="mt-2 space-y-0.5 text-xs">
                  {pockets.map((pocket) => (
                    <li key={pocket.id} className="flex justify-between">
                      <span className="text-muted-foreground">{pocket.name}</span>
                      <span className="font-semibold tabular-nums">{formatPrice(pocket.total)}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <FreeShippingBar subtotal={subtotal} threshold={store.freeShippingThreshold} className="mt-3 border-0 bg-accent/60 p-2.5" />
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-sm font-semibold text-muted-foreground">Subtotal</span>
                <span className="font-serif text-[1.65rem] leading-none text-primary">{formatPrice(subtotal)}</span>
              </div>
              <p className="mt-1 text-[11px] text-muted-foreground">Delivery and coupons are worked out at checkout.</p>
              <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                <Button asChild size="lg" onClick={closeBag}>
                  <Link href="/checkout">Checkout</Link>
                </Button>
                <Button asChild size="lg" variant="outline" onClick={closeBag}>
                  <Link href="/cart">Full bag</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** One piece in the tissue: photo, name, who it is for, quantity and price. */
function BagLine({ item, index }: { item: CartItem; index: number }) {
  const { bagHighlight, closeBag, getProduct, updateQuantity, removeItem } = useCart();
    const key = `${item.productId}|${item.size}|${item.color}`;
    const product = getProduct(item.productId);
    const fresh = key === bagHighlight;
    if (!product) return <li key={key} className="h-[92px] animate-pulse rounded-xl bg-white/70" />;
    const price = effectivePrice(product);
    const most = maxQuantity(product);
    // Pieces settle in the tissue slightly askew, as they would in a real bag.
    const tilt = ((index % 3) - 1) * 0.6;
    return (
      <li
        key={key}
        className={`flex gap-3 rounded-xl bg-white/90 p-2.5 shadow-[0_6px_14px_-10px_rgb(58_31_23/0.45)] ring-1 ${
          fresh ? "bag-drop ring-brass/60" : "ring-[#7a5c2e]/10"
        }`}
        style={{ transform: fresh ? undefined : `rotate(${tilt}deg)` }}
      >
        <Link href={`/products/${product.slug}`} onClick={closeBag} className="relative h-[76px] w-[62px] shrink-0 overflow-hidden rounded-lg bg-muted">
          {coverFor(product, item.color) ? <Image src={coverFor(product, item.color)} alt={product.name} fill sizes="62px" className="object-cover" /> : null}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              {fresh ? <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-success">Just dropped in</p> : null}
              <Link href={`/products/${product.slug}`} onClick={closeBag} className="line-clamp-2 text-[13px] font-semibold leading-snug hover:text-bead">
                {product.name}
              </Link>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{[item.size, item.color].filter(Boolean).join(" · ")}</p>
                <ForChooser lineKey={key} sizeGroup={sizeGroupFor(product)} />
            </div>
            <button
              type="button"
              onClick={() => removeItem(item.productId, item.size, item.color)}
              className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
              aria-label={`Take ${product.name} out of the bag`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-auto flex items-center justify-between pt-1.5">
            <div className="flex items-center rounded-full border border-border bg-card">
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-accent"
                aria-label={`One fewer ${product.name}`}
                onClick={() => updateQuantity(item.productId, item.size, item.color, item.quantity - 1)}
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="w-5 text-center text-xs font-semibold" aria-live="polite">{item.quantity}</span>
              <button
                type="button"
                className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-accent disabled:opacity-40"
                aria-label={`One more ${product.name}`}
                disabled={item.quantity >= most}
                onClick={() => updateQuantity(item.productId, item.size, item.color, Math.min(most, item.quantity + 1))}
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            <span className="text-sm font-bold">{formatPrice(price * item.quantity)}</span>
          </div>
        </div>
      </li>
    );
}

/** "For: Papa" — moves a piece into someone's pocket, or adds a new person on the spot. */
function ForChooser({ lineKey, sizeGroup }: { lineKey: string; sizeGroup: string }) {
  const family = useFamily();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const current = family.lines[lineKey] ?? "";

  if (adding) {
    const save = () => {
      const person = addPerson(name);
      if (person) assignLine(lineKey, person.id, sizeGroup);
      setAdding(false);
      setName("");
    };
    return (
      <form onSubmit={(event) => { event.preventDefault(); save(); }} className="mt-1">
        <input
          autoFocus
          value={name}
          maxLength={20}
          onChange={(event) => setName(event.target.value)}
          onBlur={save}
          placeholder="Who is it for?"
          aria-label="Name of the person this piece is for"
          className="h-6 w-32 rounded-full border border-input bg-card px-2.5 text-[11px] outline-none focus:border-ring"
        />
      </form>
    );
  }

  return (
    <label className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
      For
      <select
        value={current}
        onChange={(event) => {
          const next = event.target.value;
          if (next === "__new") setAdding(true);
          else assignLine(lineKey, next || null, sizeGroup);
        }}
        className="h-6 cursor-pointer rounded-full border border-dashed border-[#7a5c2e]/40 bg-transparent px-2 text-[11px] font-semibold text-brass-ink outline-none hover:border-brass focus:border-ring"
      >
        <option value="">Anyone</option>
        {family.people.map((person) => (
          <option key={person.id} value={person.id}>{person.name}</option>
        ))}
        <option value="__new">+ Someone new…</option>
      </select>
    </label>
  );
}

/** Twisted rope handles: the back one sits behind the fold, the front one in front. Ends sit over the eyelets (±52px). */
function Handles() {
  const rope = "M68 128 C 64 6, 172 6, 168 128";
  return (
    <svg aria-hidden="true" viewBox="0 0 236 128" className="pointer-events-none relative z-0 mx-auto -mb-[52px] h-[128px] w-[236px] shrink-0 overflow-visible">
      <path d="M78 120 C 76 30, 160 30, 158 120" fill="none" stroke="#5e4522" strokeOpacity="0.5" strokeWidth="6" strokeLinecap="round" />
      <path d={rope} fill="none" stroke="rgb(58 31 23 / 0.22)" strokeWidth="8" strokeLinecap="round" transform="translate(2 3)" />
      <path d={rope} fill="none" stroke="#7d5730" strokeWidth="7" strokeLinecap="round" />
      <path d={rope} fill="none" stroke="#c99a5b" strokeWidth="7" strokeLinecap="butt" strokeDasharray="2.6 3.4" />
      <path d="M70 110 C 67 16, 169 16, 166 110" fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function Eyelet({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute left-1/2 top-[12px] size-[9px] rounded-full bg-[#3a1f17] ring-[2.5px] ring-[#b08d57] shadow-[inset_0_1px_1px_rgb(0_0_0/0.5)] ${className}`}
    />
  );
}

/** The V-shaped folds where the bag's sides tuck in, as on a real carrier bag. */
function Gussets() {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 20 60" preserveAspectRatio="none" className="pointer-events-none absolute left-0 top-0 h-[74px] w-[18px]">
        <path d="M0 0 L18 30 L0 60" fill="none" stroke="#7a5c2e" strokeOpacity="0.28" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d="M0 0 L18 30 L0 60 Z" fill="#7a5c2e" fillOpacity="0.06" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 20 60" preserveAspectRatio="none" className="pointer-events-none absolute right-0 top-0 h-[74px] w-[18px]">
        <path d="M20 0 L2 30 L20 60" fill="none" stroke="#7a5c2e" strokeOpacity="0.28" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d="M20 0 L2 30 L20 60 Z" fill="#7a5c2e" fillOpacity="0.06" />
      </svg>
    </>
  );
}
