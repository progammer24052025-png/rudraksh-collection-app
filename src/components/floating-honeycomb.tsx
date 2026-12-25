"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type HoneycombItem = {
  key: string;
  /** Read out by screen readers and used as the bubble's name. */
  label: string;
  /** What sits inside the bubble: a logo, an icon and a word… */
  face: ReactNode;
  /** Optional link, followed when the middle bubble is tapped again. */
  href?: string;
  /** The bubble's own colours; white with brown text when left out. */
  background?: string;
  color?: string;
};

/** Axial hex coordinates in a spiral from the centre outwards. */
function spiral(count: number): [number, number][] {
  const cells: [number, number][] = [[0, 0]];
  // Walk each ring: start on its lower-left corner, then take `ring` steps in each of the six directions.
  const steps: [number, number][] = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
  for (let ring = 1; cells.length < count; ring++) {
    let q = -ring;
    let r = ring;
    for (const [dq, dr] of steps) {
      for (let s = 0; s < ring; s++) {
        cells.push([q, r]);
        q += dq;
        r += dr;
      }
    }
  }
  return cells.slice(0, count);
}

/**
 * A softly floating honeycomb of bubbles, like a watch's app grid: the bubble
 * in the middle is biggest and they shrink towards the edges. Drag (or swipe)
 * to wander; tap a bubble to bring it to the middle, tap it again to open it.
 * Arrow keys move between bubbles. Motion stops for people who ask for less.
 */
export function FloatingHoneycomb({
  items,
  label,
  onActiveChange,
  onOpen,
  small = 92,
  large = 118,
  className,
}: {
  items: HoneycombItem[];
  label: string;
  onActiveChange?: (index: number) => void;
  /** Called when the middle bubble is tapped again; defaults to following its link. */
  onOpen?: (index: number) => void;
  small?: number;
  large?: number;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const bubbles = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const sizes = useRef({ small, large });
  useEffect(() => {
    sizes.current = { small, large };
  }, [small, large]);

  const cells = useMemo(() => spiral(items.length).map(([q, r]) => ({ x: q + r / 2, y: r * 0.866 })), [items.length]);
  const state = useRef({ pan: { x: 0, y: 0 }, target: { x: 0, y: 0 }, drag: null as null | { x: number; y: number; px: number; py: number }, moved: false });

  const sizeFor = (width: number) => (width < 640 ? sizes.current.small : sizes.current.large);
  const gapFor = (width: number) => sizeFor(width) * 1.34;

  const focusOn = (index: number) => {
    const cell = cells[index];
    if (!cell || !box.current) return;
    const gap = gapFor(box.current.clientWidth);
    state.current.target = { x: -cell.x * gap, y: -cell.y * gap };
    activeRef.current = index;
    setActive(index);
    onActiveChange?.(index);
  };

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const tick = (time: number) => {
      const s = state.current;
      s.pan.x += (s.target.x - s.pan.x) * 0.12;
      s.pan.y += (s.target.y - s.pan.y) * 0.12;
      const width = element.clientWidth;
      const height = element.clientHeight;
      const size = sizeFor(width);
      const gap = gapFor(width);
      const reach = Math.min(width, height) * 0.72;
      cells.forEach((cell, index) => {
        const node = bubbles.current[index];
        if (!node) return;
        const floatX = reduce ? 0 : Math.sin(time / 1800 + index * 1.3) * 4;
        const floatY = reduce ? 0 : Math.cos(time / 2200 + index * 0.9) * 4;
        let x = cell.x * gap + s.pan.x;
        let y = cell.y * gap + s.pan.y;
        const distance = Math.hypot(x, y);
        const scale = Math.max(0.3, Math.min(1, 1.04 - Math.pow(distance / reach, 1.7) * 0.8));
        // A light pull inwards keeps the edges full without letting bubbles touch.
        const pull = 1 - (1 - scale) * 0.12;
        x *= pull;
        y *= pull;
        node.style.width = node.style.height = `${size}px`;
        node.style.transform = `translate3d(${width / 2 + x + floatX - size / 2}px, ${height / 2 + y + floatY - size / 2}px, 0) scale(${scale.toFixed(3)})`;
        node.style.opacity = Math.max(0.2, Math.min(1, scale * 1.05)).toFixed(2);
        node.style.zIndex = String(Math.round(scale * 100));
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // sizeFor/gapFor read refs, so the loop never needs restarting for them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cells]);

  const onPointerDown = (event: React.PointerEvent) => {
    const s = state.current;
    s.drag = { x: event.clientX, y: event.clientY, px: s.target.x, py: s.target.y };
    s.moved = false;
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const s = state.current;
    if (!s.drag) return;
    const dx = event.clientX - s.drag.x;
    const dy = event.clientY - s.drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) {
      s.moved = true;
      box.current?.setPointerCapture(event.pointerId);
    }
    s.target = { x: s.drag.px + dx, y: s.drag.py + dy };
  };
  const onPointerUp = () => {
    state.current.drag = null;
  };

  const nearest = (from: number, dx: number, dy: number) => {
    const origin = cells[from];
    let best = from;
    let bestScore = Infinity;
    cells.forEach((cell, index) => {
      const vx = cell.x - origin.x;
      const vy = cell.y - origin.y;
      if (vx * dx + vy * dy <= 0.3) return;
      const score = Math.hypot(vx, vy) - (vx * dx + vy * dy) * 0.5;
      if (score < bestScore) {
        bestScore = score;
        best = index;
      }
    });
    return best;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, [number, number]> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const next = nearest(activeRef.current, move[0], move[1]);
    focusOn(next);
    bubbles.current[next]?.focus({ preventScroll: true });
  };

  const open = (index: number) => {
    if (onOpen) onOpen(index);
    else if (items[index]?.href) window.location.assign(items[index].href!);
  };

  return (
    <div
      ref={box}
      role="group"
      aria-label={`${label} Use the arrow keys to move between them.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={cn(
        "relative h-[460px] cursor-grab touch-none select-none overflow-hidden rounded-[28px] border border-border/70 active:cursor-grabbing sm:h-[540px]",
        className,
      )}
      style={{ background: "radial-gradient(70% 60% at 50% 45%, #fffdf8 0%, #f6eee1 70%, #efe3d0 100%)" }}
    >
      {items.map((item, index) => {
        const shared = {
          ref: (node: HTMLElement | null) => {
            bubbles.current[index] = node;
          },
          tabIndex: index === active ? 0 : -1,
          "aria-label": item.label,
          draggable: false,
          onFocus: () => index !== activeRef.current && focusOn(index),
          onClick: (event: React.MouseEvent) => {
            event.preventDefault();
            if (state.current.moved) return;
            if (index === activeRef.current) open(index);
            else focusOn(index);
          },
          className:
            "honeycomb-bubble absolute left-0 top-0 flex items-center justify-center overflow-hidden rounded-full shadow-[0_10px_24px_-12px_rgb(58_31_23/0.45),inset_0_0_0_1px_rgb(176_141_87/0.28)] outline-none will-change-transform focus-visible:ring-4 focus-visible:ring-brass/60",
          style: { background: item.background ?? "#ffffff", color: item.color ?? "#3A1F17" },
        };
        return item.href ? (
          <a key={item.key} href={item.href} {...shared}>
            {item.face}
          </a>
        ) : (
          <button key={item.key} type="button" aria-pressed={index === active} {...shared}>
            {item.face}
          </button>
        );
      })}
    </div>
  );
}
