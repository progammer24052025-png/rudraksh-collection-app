"use client";

import { useRef, useState } from "react";
import { ShoppingBag, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { flyToBag } from "@/lib/fly-to-bag";
import { formatPrice } from "@/lib/store-data";
import { cn } from "@/lib/utils";

export type MirrorSlot = "top" | "bottom" | "full";

export type MirrorPiece = {
  id: string;
  /** Product id for the bag; leave out on previews, which cannot be bought. */
  productId?: string;
  name: string;
  /** Transparent hanger photo of the piece. */
  image: string;
  price: number;
  sizes: string[];
  colour: string;
  slot?: MirrorSlot;
};

const BOTTOM_WORDS = /\b(jeans?|trousers?|pants?|pyjamas?|pajamas?|shorts?|skirts?|leggings?|palazzos?|salwars?|joggers?|track ?pants?|chinos?|capris?|briefs?|trunks?|boxers?|bottoms?|dhoti)\b/i;
const FULL_WORDS = /\b(dress(es)?|gowns?|sarees?|sari|lehengas?|jumpsuits?|frocks?|anarkali|kaftans?|nighty|nightie|maxi|rompers?|onesies?|sleepsuits?|dungarees?|kurta ?sets?)\b/i;

/** Where a piece sits on the form, guessed from its name. */
export function slotFor(name: string): MirrorSlot {
  if (FULL_WORDS.test(name)) return "full";
  if (BOTTOM_WORDS.test(name)) return "bottom";
  return "top";
}

/** Each slot's box on the form, as % of the mirror's dress-form area. */
const BOX: Record<MirrorSlot, string> = {
  top: "left-[9%] top-[6%] h-[52%] w-[82%]",
  bottom: "left-[23%] top-[43%] h-[54%] w-[54%]",
  full: "left-[11%] top-[6%] h-[90%] w-[78%]",
};

/**
 * The mirror: a dress form beside the rail. Shoppers tap or drag pieces onto it
 * to see a top and a bottom (or one full-length piece) together, choose sizes,
 * and drop the whole look into the bag at once.
 */
export function MirrorLook({ pieces, className }: { pieces: MirrorPiece[]; className?: string }) {
  const { addItem, openBag } = useCart();
  const [worn, setWorn] = useState<Partial<Record<MirrorSlot, string>>>({});
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [over, setOver] = useState(false);
  const [needsSize, setNeedsSize] = useState<string | null>(null);
  const mirrorRef = useRef<HTMLDivElement>(null);

  const byId = new Map(pieces.map((piece) => [piece.id, { ...piece, slot: piece.slot ?? slotFor(piece.name) }]));
  const wornPieces = (["full", "bottom", "top"] as const).map((slot) => (worn[slot] ? byId.get(worn[slot] as string) : undefined)).filter((piece): piece is NonNullable<typeof piece> => Boolean(piece));
  const total = wornPieces.reduce((sum, piece) => sum + piece.price, 0);

  const wear = (id: string) => {
    const piece = byId.get(id);
    if (!piece) return;
    setNeedsSize(null);
    setWorn((old) => {
      if (old[piece.slot] === id) {
        const next = { ...old };
        delete next[piece.slot];
        return next;
      }
      // A full-length piece replaces the top and bottom, and the other way round.
      if (piece.slot === "full") return { full: id };
      const next = { ...old, [piece.slot]: id };
      delete next.full;
      return next;
    });
  };

  const takeOff = (slot: MirrorSlot) =>
    setWorn((old) => {
      const next = { ...old };
      delete next[slot];
      return next;
    });

  const addLook = () => {
    const missing = wornPieces.find((piece) => piece.sizes.length > 1 && !sizes[piece.id]);
    if (missing) {
      setNeedsSize(missing.id);
      toast.error(`Choose a size for ${missing.name}`);
      return;
    }
    if (wornPieces.some((piece) => !piece.productId)) {
      toast("Preview only: these sample pieces cannot be bought.");
      return;
    }
    let last = "";
    for (const piece of wornPieces) {
      const size = sizes[piece.id] ?? piece.sizes[0] ?? "Free Size";
      addItem(piece.productId as string, size, piece.colour, 1);
      last = `${piece.productId}|${size}|${piece.colour}`;
    }
    flyToBag(mirrorRef.current?.querySelector("img[data-worn]"));
    openBag(last);
  };

  if (pieces.length < 2) return null;

  return (
    <section className={cn("boutique-wall relative overflow-hidden rounded-[28px] ring-1 ring-[#7a5c2e]/15 shadow-[var(--shadow-soft)]", className)} aria-label="Try pieces together on the mannequin">
      <div className="grid gap-8 p-6 sm:p-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-center">
        {/* The mirror: arched brass frame, silvered glass, the dress form inside. */}
        <div
          ref={mirrorRef}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            const id = event.dataTransfer.getData("text/plain");
            if (id) wear(id);
          }}
          className={cn(
            "relative mx-auto aspect-[5/8] w-full max-w-[320px] rounded-t-full p-[10px] shadow-[0_30px_50px_-30px_rgb(58_31_23/0.6)] transition-transform",
            over && "scale-[1.02]",
          )}
          style={{ background: "linear-gradient(135deg, #f3dfb3, #b08d57 35%, #e9cf98 55%, #7a5c2e)" }}
        >
          <div
            className="relative h-full w-full overflow-hidden rounded-t-full"
            style={{ background: "linear-gradient(160deg, #fbfaf7 0%, #e9e6df 45%, #f7f5f0 60%, #dcd7cd 100%)" }}
          >
            {/* Glass sheen. */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30" style={{ background: "linear-gradient(115deg, transparent 30%, rgb(255 255 255 / 0.55) 38%, transparent 46%, transparent 62%, rgb(255 255 255 / 0.3) 66%, transparent 70%)" }} />
            <div className="absolute inset-x-[8%] bottom-[2%] top-[10%]">
              <DressForm />
              {(["bottom", "top", "full"] as const).map((slot) => {
                const piece = worn[slot] ? byId.get(worn[slot] as string) : undefined;
                if (!piece) return null;
                return (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={piece.id}
                    data-worn
                    src={piece.image}
                    alt={`${piece.name} on the mannequin`}
                    draggable={false}
                    className={cn("animate-in fade-in zoom-in-95 absolute object-contain object-top drop-shadow-[0_8px_10px_rgb(58_31_23/0.25)] duration-300", BOX[slot], slot === "top" ? "z-20" : "z-10")}
                  />
                );
              })}
            </div>
            {!wornPieces.length && (
              <p className="absolute inset-x-6 bottom-[8%] z-30 text-center text-xs font-semibold text-muted-foreground">
                Tap a piece, or drag it here
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <p className="eyebrow eyebrow-start">The mirror</p>
          <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight sm:text-[2.2rem]">Try it together</h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">Put a top and a bottom on the mannequin to see the look, then take the whole outfit in one go.</p>

          <ul className="mt-5 flex gap-2.5 overflow-x-auto pb-2" aria-label="Pieces you can try on">
            {[...byId.values()].map((piece) => {
              const on = worn[piece.slot] === piece.id;
              return (
                <li key={piece.id} className="shrink-0">
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData("text/plain", piece.id);
                      event.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => wear(piece.id)}
                    aria-pressed={on}
                    aria-label={`${on ? "Take off" : "Try on"} ${piece.name}`}
                    className={cn(
                      "group flex h-[118px] w-[88px] cursor-grab flex-col items-center justify-between rounded-2xl bg-card/80 p-2 ring-1 transition active:cursor-grabbing",
                      on ? "ring-2 ring-brass" : "ring-border hover:ring-brass/60",
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={piece.image} alt="" draggable={false} className="h-[78px] w-full object-contain transition-transform group-hover:-translate-y-0.5" />
                    <span className="text-[11px] font-bold">{formatPrice(piece.price)}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {wornPieces.length > 0 && (
            <div className="mt-4 space-y-2.5 rounded-2xl bg-card/90 p-4 ring-1 ring-border">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brass-ink">On the mannequin</p>
              {wornPieces.map((piece) => (
                <div key={piece.id} className={cn("rounded-xl p-1", needsSize === piece.id && "ring-2 ring-destructive/40")}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="line-clamp-1 text-sm font-semibold">{piece.name}</p>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-sm font-bold">{formatPrice(piece.price)}</span>
                      <button type="button" onClick={() => takeOff(piece.slot)} aria-label={`Take off ${piece.name}`} className="rounded-full p-0.5 text-muted-foreground hover:bg-accent">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {piece.sizes.length > 1 && (
                    <div className="mt-1.5 flex flex-wrap gap-1" role="group" aria-label={`Size for ${piece.name}`}>
                      {piece.sizes.map((size) => (
                        <button
                          key={size}
                          type="button"
                          aria-pressed={sizes[piece.id] === size}
                          onClick={() => {
                            setSizes((old) => ({ ...old, [piece.id]: size }));
                            setNeedsSize(null);
                          }}
                          className={cn(
                            "min-w-9 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                            sizes[piece.id] === size ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-brass",
                          )}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <Button type="button" size="lg" className="mt-1 w-full gap-2" onClick={addLook}>
                <ShoppingBag className="h-4 w-4" />
                Put the look in the bag · {formatPrice(total)}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** A tailor's linen dress form on a turned wooden stand. */
function DressForm() {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 340" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full">
      <defs>
        <linearGradient id="form-linen" x1="0" x2="1">
          <stop offset="0" stopColor="#d9c7a6" />
          <stop offset="0.45" stopColor="#efe3cc" />
          <stop offset="1" stopColor="#cdb892" />
        </linearGradient>
        <linearGradient id="form-wood" x1="0" x2="1">
          <stop offset="0" stopColor="#5e4522" />
          <stop offset="0.5" stopColor="#9a7444" />
          <stop offset="1" stopColor="#4a3519" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="330" rx="46" ry="7" fill="#3a1f17" fillOpacity="0.18" />
      <rect x="97" y="196" width="6" height="128" rx="3" fill="url(#form-wood)" />
      <path d="M66 326 Q100 312 134 326" fill="none" stroke="url(#form-wood)" strokeWidth="6" strokeLinecap="round" />
      <rect x="90" y="8" width="20" height="10" rx="5" fill="url(#form-wood)" />
      <path d="M88 18 H112 L114 40 H86Z" fill="url(#form-linen)" />
      <path
        d="M86 40 C 70 42, 46 46, 38 60 C 32 72, 40 92, 50 104 C 58 122, 66 140, 66 152 C 66 166, 56 178, 58 196 L142 196 C 144 178, 134 166, 134 152 C 134 140, 142 122, 150 104 C 160 92, 168 72, 162 60 C 154 46, 130 42, 114 40Z"
        fill="url(#form-linen)"
      />
      <path d="M100 40 V196" stroke="#8a6a3a" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2.5" />
      <path d="M58 196 Q100 204 142 196" fill="none" stroke="#8a6a3a" strokeOpacity="0.5" strokeWidth="1.4" />
    </svg>
  );
}
