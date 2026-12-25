"use client";

import { usePathname } from "next/navigation";

import { useFestival } from "@/lib/festivals";

const KITES = [
  { className: "left-[2.5%] top-[24%] hidden md:block", size: 46, body: "#E11D48", half: "#FDE047", tail: "#16A34A", delay: "0s" },
  { className: "right-[2.5%] top-[38%] hidden md:block", size: 38, body: "#2563EB", half: "#F97316", tail: "#E11D48", delay: "-4s" },
  { className: "right-[1.5%] top-[56%] md:hidden", size: 22, body: "#16A34A", half: "#FDE047", tail: "#2563EB", delay: "-2s" },
];

/**
 * Uttarayan over the whole shop: a few kites drift at the edges of every page
 * and one sails across the sky now and then. Small, kept to the margins,
 * never in the way of a tap (pointer-events off), and still for reduced motion.
 * Not shown in admin.
 */
export function FestivalSky() {
  const festival = useFestival();
  const pathname = usePathname() ?? "/";
  if (festival?.id !== "uttarayan" || pathname.startsWith("/admin") || pathname.startsWith("/invoice")) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[45] overflow-hidden">
      {KITES.map((kite, index) => (
        <span key={index} className={`sky-drift absolute ${kite.className}`} style={{ animationDelay: kite.delay }}>
          <Kite size={kite.size} body={kite.body} half={kite.half} tail={kite.tail} manja />
        </span>
      ))}
      <span className="sky-cross absolute left-0 top-[14%] hidden md:block" style={{ animationDelay: "-6s" }}>
        <Kite size={34} body="#7C3AED" half="#FDE047" tail="#F97316" />
      </span>
    </div>
  );
}

/** One patang: diamond, spars, a little tail, and optionally its manja trailing down. */
export function Kite({ size, body, half, tail, manja = false }: { size: number; body: string; half: string; tail: string; manja?: boolean }) {
  return (
    <svg width={size} height={size * (manja ? 2.6 : 1.7)} viewBox={`0 0 60 ${manja ? 156 : 102}`} fill="none" className="overflow-visible drop-shadow-[0_6px_6px_rgb(30_60_90/0.18)]">
      <path d="M30 2 L56 30 L30 64 L4 30 Z" fill={body} />
      <path d="M30 2 L56 30 L30 30 Z" fill={half} />
      <path d="M30 2 V64 M4 30 H56" stroke="#1e293b" strokeOpacity="0.3" strokeWidth="1" />
      <path d="M30 64 L25 73 L35 73 Z" fill={half} />
      <path d="M30 73 C 22 82, 38 88, 28 100" stroke={tail} strokeWidth="1.6" strokeLinecap="round" />
      {manja && <path d="M30 30 C 44 70, 10 110, 34 156" stroke="#8E4337" strokeOpacity="0.45" strokeWidth="0.8" />}
    </svg>
  );
}
