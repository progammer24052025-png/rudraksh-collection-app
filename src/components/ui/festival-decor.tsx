"use client";

import type { FestivalId } from "@/lib/festivals";

/**
 * Festival dressing for the clothing rail. Two layers:
 * - "wall": things on the wall behind everything (kites, gulal);
 * - "rail": things hung from the rail itself (toran, lights, lanterns), which
 *   drape between the hangers and behind the clothes.
 * Purely decorative and hidden from screen readers; animation stops for
 * reduced motion (see `.festive-*` in globals.css).
 */
export function FestivalDecor({ id, layer, width, railY }: { id: FestivalId; layer: "wall" | "rail"; width: number; railY: number }) {
  if (layer === "wall") {
    if (id === "uttarayan") return <Kites />;
    if (id === "holi") return <Gulal />;
    if (id === "navratri") return <Bunting />;
    return null;
  }
  if (!width) return null;
  if (id === "navratri") return <Toran width={width} railY={railY} />;
  if (id === "diwali") return <Lights width={width} railY={railY} palette={["#ffcf66", "#ffb347", "#ffe39a"]} lanterns />;
  if (id === "lights") return <Lights width={width} railY={railY} palette={["#ffd27a", "#e2574c", "#6fae6a", "#ffe9a8"]} />;
  return null;
}

/** Scallops hanging from the rail: their join points sit on the rail, each dips `sag` px between. */
function scallops(width: number, railY: number, sag: number, span = 230) {
  const x0 = width * 0.035;
  const x1 = width * 0.965;
  const count = Math.max(2, Math.round((x1 - x0) / span));
  const step = (x1 - x0) / count;
  const joins = Array.from({ length: count + 1 }, (_, i) => x0 + i * step);
  const along = (gap: number) => {
    const points: { x: number; y: number; i: number }[] = [];
    let n = 0;
    for (let s = 0; s < count; s += 1) {
      const a = joins[s] ?? 0;
      for (let x = a + gap / 2; x < a + step; x += gap) {
        const t = (x - a) / step;
        points.push({ x, y: railY + 4 * sag * t * (1 - t), i: n++ });
      }
    }
    return points;
  };
  const path = joins.slice(0, -1).map((a, s) => {
    const b = joins[s + 1] ?? a;
    return `M${a} ${railY} Q${(a + b) / 2} ${railY + sag * 2} ${b} ${railY}`;
  }).join(" ");
  return { joins, along, path };
}

/** Navratri toran: a marigold garland with mango leaves where it is tied to the rail. */
function Toran({ width, railY }: { width: number; railY: number }) {
  const sag = Math.min(34, Math.max(20, width * 0.025));
  const { joins, along, path } = scallops(width, railY, sag);
  const blooms = along(11);
  const colours = ["#f59e0b", "#f97316", "#fbbf24", "#ea7a10"];
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-visible" width={width} height={railY + sag * 2 + 40}>
      <path d={path} fill="none" stroke="#7a4a12" strokeOpacity="0.5" strokeWidth="1.2" />
      {blooms.map((bloom) => (
        <g key={bloom.i} transform={`translate(${bloom.x} ${bloom.y})`}>
          <circle r="6.4" fill={colours[bloom.i % colours.length]} />
          <circle r="6.4" fill="none" stroke="#b45309" strokeOpacity="0.35" strokeWidth="0.8" strokeDasharray="1.6 1.4" />
          <circle r="2.2" fill="#b45309" fillOpacity="0.55" />
        </g>
      ))}
      {joins.map((x, i) => (
        <g key={i} transform={`translate(${x} ${railY + 3})`}>
          <path d="M0 0 C -9 10, -8 24, -3 32 C 2 24, 3 10, 0 0Z" fill="#4d7c0f" transform="rotate(18)" />
          <path d="M0 0 C -9 10, -8 24, -3 32 C 2 24, 3 10, 0 0Z" fill="#3f6212" transform="rotate(-14)" />
          <circle r="5" fill="#dc2626" />
          <circle r="1.8" fill="#fde68a" />
        </g>
      ))}
    </svg>
  );
}

/** Fairy lights draped along the rail; Diwali adds paper kandil lanterns hanging from it. */
function Lights({ width, railY, palette, lanterns = false }: { width: number; railY: number; palette: string[]; lanterns?: boolean }) {
  const sag = Math.min(28, Math.max(16, width * 0.02));
  const { joins, along, path } = scallops(width, railY, sag, 200);
  const bulbs = along(26);
  const hangAt = joins.slice(1, -1).filter((_, i) => i % 2 === 0).slice(0, 3);
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-visible" width={width} height={railY + 140}>
      <defs>
        <radialGradient id="festive-glow">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={path} fill="none" stroke="#3a2a1a" strokeOpacity="0.55" strokeWidth="1" />
      {bulbs.map((bulb) => (
        <g key={bulb.i} transform={`translate(${bulb.x} ${bulb.y + 3})`}>
          <circle r="12" fill="url(#festive-glow)" className="festive-twinkle" style={{ animationDelay: `${(bulb.i * 0.37) % 2.4}s` }} />
          <ellipse rx="3.2" ry="4.4" fill={palette[bulb.i % palette.length]} />
        </g>
      ))}
      {lanterns &&
        hangAt.map((x, i) => (
          <g key={i} className="festive-sway" style={{ transformOrigin: `${x}px ${railY}px`, animationDelay: `${i * 0.6}s` }}>
            <line x1={x} y1={railY} x2={x} y2={railY + 46} stroke="#5e4522" strokeWidth="1" />
            <circle cx={x} cy={railY + 70} r="30" fill="url(#festive-glow)" opacity="0.7" />
            <g transform={`translate(${x} ${railY + 70})`}>
              <path d="M0 -24 L16 -8 L16 10 L0 24 L-16 10 L-16 -8Z" fill={i % 2 ? "#c2410c" : "#b91c1c"} />
              <path d="M0 -24 L8 -8 L8 10 L0 24 L-8 10 L-8 -8Z" fill="#f59e0b" fillOpacity="0.85" />
              <path d="M-16 -8 L16 -8 M-16 10 L16 10" stroke="#fde68a" strokeWidth="1" />
              <path d="M-6 24 L-8 40 M0 24 L0 42 M6 24 L8 40" stroke="#f59e0b" strokeWidth="1.2" />
            </g>
          </g>
        ))}
    </svg>
  );
}

/** Uttarayan: kites drifting across the wall on their strings. */
function Kites() {
  const kites = [
    { left: "8%", top: "10%", size: 64, colour: "#e11d48", accent: "#fde047", delay: "0s" },
    { left: "80%", top: "6%", size: 54, colour: "#2563eb", accent: "#f97316", delay: "1.4s" },
    { left: "90%", top: "26%", size: 42, colour: "#16a34a", accent: "#fef3c7", delay: "2.6s" },
    { left: "18%", top: "30%", size: 36, colour: "#f59e0b", accent: "#7c3aed", delay: "0.8s" },
  ];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-[5] overflow-hidden">
      {kites.map((kite, i) => (
        <svg key={i} viewBox="0 0 60 110" width={kite.size} height={kite.size * 1.8} className="festive-kite absolute" style={{ left: kite.left, top: kite.top, animationDelay: kite.delay }}>
          <path d="M30 2 L56 30 L30 64 L4 30Z" fill={kite.colour} />
          <path d="M30 2 L56 30 L30 30Z" fill={kite.accent} fillOpacity="0.9" />
          <path d="M30 2 V64 M4 30 H56" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />
          <path d="M30 64 L24 76 L36 76Z" fill={kite.accent} />
          <path d="M30 76 C 22 86, 40 94, 28 108" fill="none" stroke="#000" strokeOpacity="0.18" strokeWidth="0.8" />
        </svg>
      ))}
    </div>
  );
}

/** Holi: soft clouds of gulal on the wall. */
function Gulal() {
  const clouds = [
    { at: "8% 18%", colour: "236 72 153" },
    { at: "92% 12%", colour: "250 204 21" },
    { at: "86% 70%", colour: "34 197 94" },
    { at: "14% 78%", colour: "59 130 246" },
    { at: "50% 4%", colour: "249 115 22" },
  ];
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-[5]"
      style={{ background: clouds.map((cloud) => `radial-gradient(circle at ${cloud.at}, rgb(${cloud.colour} / 0.28), transparent 22%)`).join(", ") }}
    />
  );
}

/** Navratri: a line of garba-coloured flags across the top of the wall. */
function Bunting() {
  const colours = ["#db2777", "#f97316", "#16a34a", "#eab308", "#2563eb", "#9333ea"];
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-[5] h-12 w-full" preserveAspectRatio="none" viewBox="0 0 400 40">
      <path d="M0 4 Q200 22 400 4" fill="none" stroke="#7a4a12" strokeOpacity="0.4" strokeWidth="0.6" />
      {Array.from({ length: 24 }, (_, i) => {
        const x = 8 + i * 16.3;
        const t = x / 400;
        const y = 4 + 18 * 4 * t * (1 - t) * 0.5;
        return <path key={i} d={`M${x - 5} ${y} L${x + 5} ${y} L${x} ${y + 12}Z`} fill={colours[i % colours.length]} fillOpacity="0.8" />;
      })}
    </svg>
  );
}
