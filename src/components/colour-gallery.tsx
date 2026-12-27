"use client";

import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

import Image from "@/components/store-image";

export type DyeOrigin = { x: number; y: number };

type Layer = { src: string; key: number };
type Incoming = Layer & { hex: string; origin: DyeOrigin; reach: number };

/**
 * The product's main photo, which changes colour with a "dye dip": when a
 * colour with its own photos is chosen, the new photo soaks outwards from the
 * swatch that was tapped, with a soft wet edge in that colour, until it fills
 * the frame. Picking another photo of the same colour just switches it. For
 * reduced motion the new photo fades in instead.
 */
export const ColourGallery = forwardRef<
  HTMLDivElement,
  {
    src: string | undefined;
    alt: string;
    /** Changes when the colour changes; a new value with a new photo starts the dye. */
    colourKey: string;
    hex: string;
    /** Where the dye starts, in px inside the frame; the centre when not given. */
    origin: DyeOrigin | null;
    children?: ReactNode;
  }
>(function ColourGallery({ src, alt, colourKey, hex, origin, children }, ref) {
  const reduce = useReducedMotion();
  const frame = useRef<HTMLDivElement | null>(null);
  const counter = useRef(0);
  const [base, setBase] = useState<Layer | null>(src ? { src, key: 0 } : null);
  const [incoming, setIncoming] = useState<Incoming | null>(null);
  const lastColour = useRef(colourKey);

  const shown = useRef<string | null>(src ?? null);

  useEffect(() => {
    if (!src || src === shown.current) return;
    const colourChanged = colourKey !== lastColour.current;
    lastColour.current = colourKey;
    const hadPhoto = shown.current !== null;
    shown.current = src;
    if (!colourChanged || !hadPhoto) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIncoming(null);
      setBase({ src, key: ++counter.current });
      return;
    }
    const box = frame.current?.getBoundingClientRect();
    const width = box?.width ?? 600;
    const height = box?.height ?? 800;
    const start = origin ?? { x: width / 2, y: height / 2 };
    // Far enough from the start point to cover every corner.
    const reach =
      Math.max(
        Math.hypot(start.x, start.y),
        Math.hypot(width - start.x, start.y),
        Math.hypot(start.x, height - start.y),
        Math.hypot(width - start.x, height - start.y),
      ) + 40;
    setIncoming({ src, key: ++counter.current, hex, origin: start, reach });
  }, [src, colourKey, hex, origin]);

  useEffect(() => {
    lastColour.current = colourKey;
  }, [colourKey]);

  const finish = () => {
    if (!incoming) return;
    setBase({ src: incoming.src, key: incoming.key });
    setIncoming(null);
  };

  return (
    <div
      ref={(node) => {
        frame.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      className="relative aspect-[3/4] overflow-hidden rounded-[24px] bg-muted ring-1 ring-black/[0.04]"
    >
      {base ? (
        <Image key={base.key} src={base.src} alt={alt} fill className="object-cover" priority />
      ) : (
        <div className="flex h-full items-center justify-center text-muted-foreground">No image</div>
      )}

      {incoming && (
        <>
          <motion.div
            key={incoming.key}
            className="absolute inset-0"
            initial={reduce ? { opacity: 0 } : { clipPath: `circle(0px at ${incoming.origin.x}px ${incoming.origin.y}px)` }}
            animate={reduce ? { opacity: 1 } : { clipPath: `circle(${incoming.reach}px at ${incoming.origin.x}px ${incoming.origin.y}px)` }}
            transition={{ duration: reduce ? 0.25 : 0.95, ease: [0.65, 0, 0.35, 1] }}
            onAnimationComplete={finish}
          >
            <Image src={incoming.src} alt={alt} fill className="object-cover" priority />
          </motion.div>
          {!reduce && (
            // The wet edge: a soft ring of the new colour riding the front of the dye.
            <motion.span
              key={`edge-${incoming.key}`}
              aria-hidden
              className="pointer-events-none absolute rounded-full"
              style={{
                left: incoming.origin.x,
                top: incoming.origin.y,
                translateX: "-50%",
                translateY: "-50%",
                boxShadow: `0 0 0 10px ${hex}55, 0 0 40px 18px ${hex}66`,
                mixBlendMode: "multiply",
              }}
              initial={{ width: 0, height: 0, opacity: 0.9 }}
              animate={{ width: incoming.reach * 2, height: incoming.reach * 2, opacity: 0 }}
              transition={{ duration: 0.95, ease: [0.65, 0, 0.35, 1] }}
            />
          )}
        </>
      )}

      {children}
    </div>
  );
});
