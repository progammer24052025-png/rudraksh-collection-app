"use client";

import { useEffect, useId, useMemo, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { Hind_Vadodara } from "next/font/google";

import { BrandSeal } from "@/components/kit/brand-mark";
import { LAUNCH_SEEN_KEY as SEEN_KEY } from "@/lib/launch";

/**
 * Uttarayan launch: a Vadodara terrace at sunrise. The shop's patang, with the
 * seal as its chand, lifts off the parapet on manja from the firki, wins a
 * pech against a rival kite ("કાઇપો છે!") and flies up out of view, opening
 * the shop. After sunset it is the evening sky instead, with a line of tukkal
 * lanterns hanging from the string. About 3 seconds; tap anywhere to skip.
 *
 * LAUNCH_BOOT_SCRIPT decides, before the page paints, whether it plays: only
 * in the Uttarayan season, once per visit, never in Admin or for crawlers.
 * It picks daytime from 7:00 to 18:15 on the customer's clock (sunset in
 * Vadodara in January), after sunset otherwise, and covers the page in the
 * matching sky until this component takes over.
 */
export type LaunchTime = "day" | "evening";

const gujarati = Hind_Vadodara({ subsets: ["gujarati"], weight: ["700"], display: "swap" });

const INK = "#3A1F17";
const BAMBOO = "#C9A26B";

type Paper = { top: string; bottom: string; edge: string };
const OURS: Paper = { top: "#B5364A", bottom: "#F2A93B", edge: "#7A2433" };
const RIVAL: Paper = { top: "#2B59C3", bottom: "#1FA38A", edge: "#173B85" };
const FAR: Paper[] = [
  { top: "#E11D48", bottom: "#FDE047", edge: "#9F1239" },
  { top: "#7C3AED", bottom: "#F472B6", edge: "#5B21B6" },
  { top: "#16A34A", bottom: "#FACC15", edge: "#166534" },
  { top: "#F97316", bottom: "#38BDF8", edge: "#C2410C" },
  { top: "#0EA5E9", bottom: "#F43F5E", edge: "#0369A1" },
];

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** A real patang: tissue paper on a bamboo dhaddho (spine) and bowed kamaan, with a phudadi tail. */
function Patang({ size, paper, seal = false, dark = false }: { size: number; paper: Paper; seal?: boolean; dark?: boolean }) {
  const id = `p${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <span className="relative block" style={{ width: size, height: size * 1.12 }}>
      <svg viewBox="0 0 100 112" width={size} height={size * 1.12} className="overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={`${id}-sheen`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity={dark ? 0.12 : 0.35} />
            <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#2a160f" floodOpacity={dark ? 0.45 : 0.22} />
          </filter>
        </defs>
        <g filter={`url(#${id}-shadow)`}>
          <path d="M50 6 L97 48 L50 92 L3 48 Z" fill={paper.bottom} fillOpacity="0.94" />
          <path d="M3 48 Q50 17 97 48 L50 6 Z" fill={paper.top} fillOpacity="0.95" />
          <path d="M50 6 L97 48 L50 92 L3 48 Z" fill={`url(#${id}-sheen)`} />
          <path d="M50 6 L97 48 L50 92 L3 48 Z" fill="none" stroke={paper.edge} strokeWidth="1.3" strokeLinejoin="round" />
          {/* reinforcements at the tips and the centre, like the paper patches makers glue on */}
          <path d="M50 6 L58 13 L50 18 L42 13 Z" fill={paper.edge} fillOpacity="0.55" />
          <path d="M44 86 L50 92 L56 86 Z" fill={paper.edge} fillOpacity="0.55" />
          <path d="M50 6 V92" stroke={BAMBOO} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M3 48 Q50 17 97 48" stroke={BAMBOO} strokeWidth="1.9" fill="none" strokeLinecap="round" />
          <path d="M42 92 L50 108 L58 92 Z" fill={paper.top} />
          <path d="M45 101 L42 111 M50 108 V112 M55 101 L58 111" stroke={paper.top} strokeWidth="1" strokeLinecap="round" />
          {seal && <circle cx="50" cy="53" r="15.5" fill="#F6EFE4" stroke={paper.edge} strokeWidth="1" />}
        </g>
      </svg>
      {seal && (
        <span
          className="absolute grid place-items-center"
          style={{ left: "50%", top: `${(53 / 112) * 100}%`, transform: "translate(-50%,-50%)" }}
        >
          <BrandSeal size={Math.round(size * 0.27)} />
        </span>
      )}
    </span>
  );
}

/** Kites in the wind never sit still. */
function Flutter({ children, amount = 4, speed = 1.3, delay = 0 }: { children: React.ReactNode; amount?: number; speed?: number; delay?: number }) {
  return (
    <motion.span
      className="block"
      style={{ transformOrigin: "50% 45%" }}
      animate={{ rotate: [-amount, amount * 0.7, -amount * 0.4, amount, -amount], y: [0, -3, 1, -2, 0] }}
      transition={{ duration: speed * 2, repeat: Infinity, ease: "easeInOut", delay }}
    >
      {children}
    </motion.span>
  );
}

function bezier(p0: [number, number], c: [number, number], p1: [number, number], t: number): [number, number] {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]];
}

/** The manja hangs in a gentle curve from the firki to the kite's bridle. */
function sag(x0: number, y0: number, x1: number, y1: number): [number, number] {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  return [(x0 + x1) / 2 + dist * 0.1, (y0 + y1) / 2 + dist * 0.16];
}

function rand(seed: number) {
  let s = seed;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

/* ── The city: water tanks, a temple shikhara and the palace domes on the skyline ── */
function Skyline({ w, h, evening }: { w: number; h: number; evening: boolean }) {
  const shapes = useMemo(() => {
    const r = rand(5);
    const far: string[] = [];
    const near: string[] = [];
    let x = -20;
    while (x < w + 40) {
      const bw = 36 + r() * 60;
      const bh = 18 + r() * 46;
      far.push(`M${x} ${h} V${h - bh} H${x + bw} V${h} Z`);
      if (r() > 0.6) far.push(`M${x + bw * 0.6} ${h - bh} v-12 h14 v12 Z`);
      x += bw + 4;
    }
    // A palace with domes and a tall clock tower, for Vadodara
    const px = w * 0.58;
    const base = h - 54;
    far.push(`M${px} ${h} V${base} H${px + 150} V${h} Z`);
    [12, 52, 98, 138].forEach((dx) => far.push(`M${px + dx - 9} ${base} a9 11 0 0 1 18 0 Z M${px + dx - 1} ${base - 11} h2 v-6 h-2 Z`));
    far.push(`M${px + 66} ${base} V${base - 44} H${px + 84} V${base} Z M${px + 62} ${base - 44} a13 16 0 0 1 26 0 Z M${px + 74} ${base - 60} h2 v-9 h-2 Z`);
    // A temple shikhara with its flag
    const tx = w * 0.2;
    far.push(`M${tx} ${h} V${h - 40} L${tx + 16} ${h - 78} L${tx + 32} ${h - 40} V${h} Z M${tx + 16} ${h - 78} v-12 l10 4 l-10 4 Z`);
    x = -10;
    while (x < w + 40) {
      const bw = 50 + r() * 80;
      const bh = 10 + r() * 28;
      near.push(`M${x} ${h} V${h - bh} H${x + bw} V${h} Z`);
      if (r() > 0.5) near.push(`M${x + bw * 0.3} ${h - bh} v-16 h18 v16 Z M${x + bw * 0.3 - 2} ${h - bh - 16} h22 v-3 h-22 Z`);
      x += bw + 6;
    }
    return { far: far.join(" "), near: near.join(" ") };
  }, [w, h]);
  return (
    <svg className="absolute inset-0 h-full w-full" aria-hidden>
      <path d={shapes.far} fill={evening ? "#2b2350" : "#9db9d0"} fillOpacity={evening ? 0.9 : 0.75} />
      <path d={shapes.near} fill={evening ? "#1d1636" : "#7d97b0"} fillOpacity={evening ? 0.95 : 0.8} />
    </svg>
  );
}

/* ── Our terrace: a parapet with a jali of little arches, and the firki ── */
function Parapet({ w, wallH, evening }: { w: number; wallH: number; evening: boolean }) {
  return (
    <div className="absolute inset-x-0 bottom-0" style={{ height: wallH + 10 }}>
      <div className="h-[10px] w-full" style={{ background: evening ? "linear-gradient(#5a3c4f,#3d2737)" : "linear-gradient(#f3dfc0,#dcbf96)" }} />
      <svg width={w} height={wallH} className="block" aria-hidden>
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={evening ? "#43283a" : "#c9805f"} />
            <stop offset="1" stopColor={evening ? "#2a1824" : "#a65c43"} />
          </linearGradient>
          <pattern id="jali" width="38" height={wallH} patternUnits="userSpaceOnUse">
            <path d={`M8 ${wallH * 0.78} V${wallH * 0.36} a11 11 0 0 1 22 0 V${wallH * 0.78} Z`} fill={evening ? "#1a0f17" : "#7d3f2d"} fillOpacity={evening ? 0.7 : 0.45} />
          </pattern>
        </defs>
        <rect width={w} height={wallH} fill="url(#wall)" />
        <rect width={w} height={wallH} fill="url(#jali)" />
      </svg>
    </div>
  );
}

function Firki({ x, y, spinning }: { x: number; y: number; spinning: boolean }) {
  return (
    <div className="absolute" style={{ left: x - 34, top: y - 30, width: 68, height: 60 }} aria-hidden>
      <svg viewBox="0 0 68 60" width="68" height="60" className="overflow-visible">
        <path d="M2 30 H14 M54 30 H66" stroke="#8a5a2b" strokeWidth="4" strokeLinecap="round" />
        <rect x="14" y="10" width="40" height="40" rx="6" fill="#a8743f" />
        <clipPath id="drum">
          <rect x="18" y="14" width="32" height="32" rx="4" />
        </clipPath>
        <g clipPath="url(#drum)">
          <rect x="18" y="14" width="32" height="32" fill="#E2486A" />
          <motion.g
            animate={spinning ? { y: [0, -8] } : { y: 0 }}
            transition={spinning ? { duration: 0.18, repeat: Infinity, ease: "linear" } : { duration: 0.3 }}
          >
            {Array.from({ length: 7 }, (_, i) => (
              <path key={i} d={`M18 ${14 + i * 8} H50`} stroke="#9F1239" strokeOpacity="0.45" strokeWidth="1.6" />
            ))}
          </motion.g>
        </g>
        <rect x="14" y="10" width="40" height="40" rx="6" fill="none" stroke="#6e4520" strokeWidth="2" />
      </svg>
    </div>
  );
}

/** A tukkal: a paper lantern hung on the kite's string after dark. */
function Tukkal({ t, from, kx, ky, delay }: { t: number; from: [number, number]; kx: MotionValue<number>; ky: MotionValue<number>; delay: number }) {
  const x = useTransform(() => {
    const to: [number, number] = [kx.get(), ky.get()];
    return bezier(from, sag(from[0], from[1], to[0], to[1]), to, t)[0];
  });
  const y = useTransform(() => {
    const to: [number, number] = [kx.get(), ky.get()];
    return bezier(from, sag(from[0], from[1], to[0], to[1]), to, t)[1];
  });
  return (
    <motion.span className="absolute left-0 top-0" style={{ x, y }}>
      <motion.span
        className="block -translate-x-1/2"
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay, type: "spring", stiffness: 380, damping: 18 }}
      >
        <motion.span
          className="block h-[16px] w-[12px] rounded-[4px]"
          style={{ background: "radial-gradient(circle at 50% 40%, #fff3c4, #ffb347 55%, #e2611c)", boxShadow: "0 0 16px 7px rgb(255 170 70 / 0.6)" }}
          animate={{ opacity: [1, 0.78, 1, 0.9, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, delay: delay + 0.3 }}
        />
      </motion.span>
    </motion.span>
  );
}

function FarKites({ w, h, evening }: { w: number; h: number; evening: boolean }) {
  const kites = useMemo(() => {
    const r = rand(21);
    return Array.from({ length: 11 }, (_, i) => ({
      x: r() * w,
      y: h * (0.06 + r() * 0.42),
      size: 12 + r() * 22,
      paper: FAR[i % FAR.length],
      drift: (r() - 0.5) * 60,
      speed: 1 + r(),
    }));
  }, [w, h]);
  return (
    <>
      {kites.map((kite, i) => (
        <motion.span
          key={i}
          className="absolute"
          style={{ left: kite.x, top: kite.y, opacity: evening ? 0.35 : 0.4 + kite.size / 70, filter: kite.size < 20 ? "blur(0.6px)" : undefined }}
          animate={{ x: [0, kite.drift, 0], y: [0, -10, 0] }}
          transition={{ duration: 5 * kite.speed, repeat: Infinity, ease: "easeInOut" }}
        >
          <Flutter amount={10} speed={0.8 * kite.speed} delay={i * 0.1}>
            <Patang size={kite.size} paper={kite.paper} dark={evening} />
          </Flutter>
        </motion.span>
      ))}
    </>
  );
}

function Stars({ w, h }: { w: number; h: number }) {
  const stars = useMemo(() => {
    const r = rand(3);
    return Array.from({ length: 40 }, () => ({ x: r() * w, y: r() * h * 0.5, s: r() * 1.8 + 0.6, d: r() * 2 }));
  }, [w, h]);
  return (
    <>
      {stars.map((star, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: star.x, top: star.y, width: star.s, height: star.s }}
          animate={{ opacity: [0.2, 0.9, 0.2] }}
          transition={{ duration: 2 + star.d, repeat: Infinity, delay: star.d }}
        />
      ))}
    </>
  );
}

function Greeting({ evening, top }: { evening: boolean; top: number }) {
  const colour = evening ? "#FCEBD2" : INK;
  return (
    <div className="pointer-events-none absolute inset-x-0 px-6 text-center" style={{ top, color: colour }}>
      <motion.p
        className={`${gujarati.className} font-bold leading-[1.05] tracking-tight`}
        style={{ fontSize: evening ? "clamp(30px, 7.4vw, 66px)" : "clamp(52px, 13vw, 112px)", textShadow: evening ? "0 2px 24px rgb(255 170 70 / 0.35)" : "0 2px 0 rgb(255 255 255 / 0.4)" }}
        initial={{ opacity: 0, scale: 0.7, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 16 }}
      >
        {evening ? "ઉત્તરાયણની હાર્દિક શુભેચ્છાઓ" : "કાઇપો છે!"}
      </motion.p>
      <motion.p
        className="mt-1 font-serif text-lg italic sm:text-xl"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 0.9, y: 0 }}
        transition={{ delay: 0.18, duration: 0.35 }}
      >
        {evening ? "Happy Uttarayan" : "Kai po che!"}
      </motion.p>
      <motion.div
        className="mx-auto mt-3 flex items-center justify-center gap-3 text-[10px] font-bold uppercase tracking-[0.28em] sm:text-[11px]"
        style={{ color: evening ? "#E9C9A0" : "#7A5C2E" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.4 }}
      >
        <span className="h-px w-8" style={{ background: "currentColor" }} />
        {evening ? "From Rudraksh Collection, Vadodara" : "Happy Uttarayan · Rudraksh Collection"}
        <span className="h-px w-8" style={{ background: "currentColor" }} />
      </motion.div>
    </div>
  );
}

function Scene({ w, h, evening, onFinish }: { w: number; h: number; evening: boolean; onFinish: () => void }) {
  const ks = clamp(Math.min(w, h) * 0.27, 96, 170);
  const rs = ks * 0.78;
  const wallH = clamp(h * 0.11, 64, 110);
  const firki: [number, number] = [w * 0.15, h - wallH - 30];
  const anchor: [number, number] = [firki[0] + 4, firki[1] - 8];
  const rivalAnchor: [number, number] = [w + 30, h * 0.72];

  const ox = useMotionValue(anchor[0] + 30);
  const oy = useMotionValue(anchor[1] - 30);
  const rx = useMotionValue(w + rs);
  const ry = useMotionValue(h * 0.5);
  const rrot = useMotionValue(0);
  const os = useMotionValue(0.55);
  const cut = useMotionValue(0);
  const [phase, setPhase] = useState<"launch" | "won" | "away">("launch");
  const [flash, setFlash] = useState<[number, number] | null>(null);

  // the bridle sits a little above the kite's centre
  const bridle = (x: number, y: number): [number, number] => [x, y + ks * 0.04];

  const ourString = useTransform(() => {
    const [x1, y1] = bridle(ox.get(), oy.get());
    const [cx, cy] = sag(anchor[0], anchor[1], x1, y1);
    return `M${anchor[0]} ${anchor[1]} Q${cx} ${cy} ${x1} ${y1}`;
  });
  const rivalString = useTransform(() => {
    const x1 = rx.get();
    const y1 = ry.get();
    const [cx, cy] = sag(rivalAnchor[0], rivalAnchor[1], x1, y1);
    return `M${rivalAnchor[0]} ${rivalAnchor[1]} Q${cx} ${cy} ${x1} ${y1}`;
  });
  const looseString = useTransform(() => {
    const x = rx.get();
    const y = ry.get();
    return `M${x} ${y} C${x + 26} ${y + 50}, ${x - 34} ${y + 110}, ${x + 8} ${y + 190}`;
  });
  const rivalStringOpacity = useTransform(cut, [0, 1], [1, 0]);

  useEffect(() => {
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, fn: () => void) => timers.push(setTimeout(() => alive && fn(), ms));
    const our = { x: w * 0.42, y: h * 0.25 };

    animate(ox, [anchor[0] + 30, w * 0.3, w * 0.4, our.x], { duration: 1.15, times: [0, 0.4, 0.8, 1], ease: "easeOut", delay: 0.15 });
    animate(oy, [anchor[1] - 30, h * 0.48, h * 0.27, our.y], { duration: 1.15, times: [0, 0.4, 0.8, 1], ease: "easeOut", delay: 0.15 });
    animate(os, [0.55, 0.85, 1], { duration: 1.15, ease: "easeOut", delay: 0.15 });

    if (!evening) {
      // the rival comes in high from the right, then dives across our string: a pech
      animate(ry, [h * 0.5, h * 0.3, h * 0.19, h * 0.19, h * 0.36], { duration: 1.25, times: [0, 0.45, 0.75, 0.85, 1], ease: "easeInOut", delay: 0.3 });
      // each beat waits for the one before, so a slow phone never shows them out of order
      animate(rx, [w + rs, w * 0.8, w * 0.64, w * 0.6, w * 0.3], { duration: 1.25, times: [0, 0.45, 0.75, 0.85, 1], ease: "easeInOut", delay: 0.3 }).then(() => {
        if (!alive) return;
        const [x1, y1] = bridle(ox.get(), oy.get());
        setFlash(bezier(anchor, sag(anchor[0], anchor[1], x1, y1), [x1, y1], 0.7));
        cut.set(1);
        setPhase("won");
        // a cut kite does not fall straight: it floats off, rocking, the loose manja trailing
        animate(rx, -rs * 1.2, { duration: 2.2, ease: [0.4, 0, 0.8, 0.6] });
        animate(ry, [ry.get(), ry.get() - h * 0.04, h * 0.1], { duration: 2.2, ease: "easeInOut" });
        animate(rrot, [0, -28, 22, -16, 34], { duration: 2, ease: "easeInOut" });
        animate(oy, [oy.get(), oy.get() - h * 0.05, oy.get() - h * 0.03], { duration: 0.6, ease: "easeOut" });
        later(1200, () => {
          setPhase("away");
          animate(oy, -ks * 2, { duration: 0.8, ease: [0.5, 0, 0.9, 0.6] });
          animate(ox, ox.get() + w * 0.06, { duration: 0.8 });
          later(300, onFinish);
        });
      });
    } else {
      later(1250, () => setPhase("won"));
      later(2900, () => {
        setPhase("away");
        animate(oy, -ks * 2, { duration: 0.9, ease: [0.5, 0, 0.9, 0.6] });
      });
      later(3200, onFinish);
    }
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
    // the scene plays once per mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          background: evening
            ? "linear-gradient(180deg, #0d1736 0%, #24275a 42%, #6c3f6e 74%, #d9805a 100%)"
            : "linear-gradient(180deg, #78b2e3 0%, #b3d8f2 42%, #f4e3c8 78%, #f5c999 100%)",
        }}
      />
      {/* the winter sun, low over the city */}
      <motion.div
        className="absolute rounded-full"
        style={{
          left: w * 0.72 - 90,
          width: 180,
          height: 180,
          background: evening ? "radial-gradient(circle, #ffd9a0 0%, #ff9b5e 45%, transparent 70%)" : "radial-gradient(circle, #fffbe8 0%, #ffe4a3 38%, rgb(255 214 140 / 0) 70%)",
        }}
        initial={{ top: h * (evening ? 0.92 : 0.5), opacity: 0.6 }}
        animate={{ top: h * (evening ? 0.82 : 0.08), opacity: 1 }}
        transition={{ duration: 2.4, ease: "easeOut" }}
      />
      {evening && <Stars w={w} h={h} />}
      <FarKites w={w} h={h} evening={evening} />

      <motion.div
        className="absolute inset-x-0 bottom-0"
        style={{ height: h }}
        animate={phase === "away" ? { y: h * 0.18 } : { y: 0 }}
        transition={{ duration: 0.8, ease: [0.5, 0, 0.9, 0.6] }}
      >
        <div className="absolute inset-x-0" style={{ top: 0, height: h - wallH - 10 }}>
          <Skyline w={w} h={h - wallH - 10} evening={evening} />
        </div>
        <Parapet w={w} wallH={wallH} evening={evening} />
        <Firki x={firki[0]} y={firki[1]} spinning={phase === "launch"} />
      </motion.div>

      <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden>
        <motion.path d={ourString} fill="none" stroke={evening ? "#f3c4a8" : "#9F1239"} strokeOpacity={evening ? 0.7 : 0.85} strokeWidth={1.2} />
        {!evening && (
          <>
            <motion.path d={rivalString} fill="none" stroke="#1E3A8A" strokeOpacity={0.7} strokeWidth={1.1} style={{ opacity: rivalStringOpacity }} />
            <motion.path d={looseString} fill="none" stroke="#1E3A8A" strokeOpacity={0.55} strokeWidth={1} style={{ opacity: cut }} />
            {phase !== "launch" && (
              // the glass-coated manja glints as it cuts
              <motion.path
                d={ourString}
                fill="none"
                stroke="#fff"
                strokeWidth={2.4}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="0.1 1.2"
                initial={{ strokeDashoffset: 0.1, opacity: 1 }}
                animate={{ strokeDashoffset: -1, opacity: 0 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              />
            )}
          </>
        )}
      </svg>

      {evening && [0.3, 0.42, 0.54, 0.66, 0.78].map((t, i) => <Tukkal key={t} t={t} from={anchor} kx={ox} ky={oy} delay={0.55 + i * 0.12} />)}

      {flash && (
        <motion.span
          className="pointer-events-none absolute h-28 w-28 rounded-full"
          style={{ left: flash[0] - 56, top: flash[1] - 56, background: "radial-gradient(circle, #fff 0%, rgb(255 236 150 / 0.9) 25%, transparent 65%)" }}
          initial={{ scale: 0.2, opacity: 0 }}
          animate={{ scale: [0.2, 1.4, 1.8], opacity: [0, 1, 0] }}
          transition={{ duration: 0.55 }}
        />
      )}

      {!evening && (
        <motion.div className="absolute left-0 top-0" style={{ x: rx, y: ry, rotate: rrot }}>
          <span className="block -translate-x-1/2 -translate-y-1/2">
            <Flutter amount={5} speed={1.1}>
              <Patang size={rs} paper={RIVAL} />
            </Flutter>
          </span>
        </motion.div>
      )}
      <motion.div className="absolute left-0 top-0" style={{ x: ox, y: oy, scale: os, originX: 0, originY: 0 }}>
        <motion.span
          className="block -translate-x-1/2 -translate-y-1/2"
          animate={phase === "won" && !evening ? { scale: [1, 1.1, 1] } : { scale: 1 }}
          transition={{ duration: 0.5 }}
        >
          <Flutter amount={3.5} speed={1.2}>
            <Patang size={ks} paper={OURS} seal dark={evening} />
          </Flutter>
        </motion.span>
      </motion.div>

      <AnimatePresence>{phase !== "launch" && <Greeting evening={evening} top={h * (evening ? 0.44 : 0.43)} />}</AnimatePresence>
    </div>
  );
}

/** For people who turn animation off: one calm frame. */
function Still({ w, h, evening }: { w: number; h: number; evening: boolean }) {
  const wallH = clamp(h * 0.11, 64, 110);
  return (
    <div className="absolute inset-0" style={{ background: evening ? "linear-gradient(180deg,#0d1736,#6c3f6e 74%,#d9805a)" : "linear-gradient(180deg,#78b2e3,#b3d8f2 42%,#f4e3c8 78%,#f5c999)" }}>
      <div className="absolute inset-x-0" style={{ top: 0, height: h - wallH - 10 }}>
        <Skyline w={w} h={h - wallH - 10} evening={evening} />
      </div>
      <Parapet w={w} wallH={wallH} evening={evening} />
      <div className="absolute left-1/2 -translate-x-1/2" style={{ top: h * 0.12 }}>
        <Patang size={clamp(Math.min(w, h) * 0.27, 96, 170)} paper={OURS} seal dark={evening} />
      </div>
      <Greeting evening={evening} top={h * 0.44} />
    </div>
  );
}

export function LaunchIntro({ time, onDone }: { time: LaunchTime; onDone?: () => void }) {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(true);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const evening = time === "evening";

  useEffect(() => {
    setSize({ w: window.innerWidth, h: window.innerHeight });
  }, []);

  useEffect(() => {
    if (!reduce) return;
    const timer = setTimeout(() => setShow(false), 1600);
    return () => clearTimeout(timer);
  }, [reduce]);

  useEffect(() => {
    if (!show) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setShow(false);
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [show]);

  return (
    <AnimatePresence onExitComplete={onDone}>
      {show && (
        <motion.div
          key="launch"
          role="dialog"
          aria-label="Happy Uttarayan from Rudraksh Collection"
          className="fixed inset-0 z-[200] cursor-pointer select-none overflow-hidden"
          onClick={() => setShow(false)}
          style={{ background: evening ? "#0d1736" : "#b3d8f2" }}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.55, ease: "easeOut" } }}
        >
          {size &&
            (reduce ? (
              <Still w={size.w} h={size.h} evening={evening} />
            ) : (
              <Scene w={size.w} h={size.h} evening={evening} onFinish={() => setShow(false)} />
            ))}
          <span className="absolute bottom-5 right-5 rounded-full bg-white/75 px-4 py-2 text-xs font-semibold text-[#3A1F17] shadow backdrop-blur">
            Tap to skip
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Plays the launch when the boot script asked for it, then gets out of the way. */
export function UttarayanLaunch() {
  const [time, setTime] = useState<LaunchTime | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    const wanted = root.getAttribute("data-launch");
    if (wanted !== "day" && wanted !== "evening") return;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // private mode: it may play again, which is harmless
    }
    setTime(wanted);
    // the intro paints its own sky now, so the boot cover can go
    const frame = requestAnimationFrame(() => root.removeAttribute("data-launch"));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!time) return null;
  return <LaunchIntro time={time} onDone={() => setTime(null)} />;
}
