"use client";

import { useEffect, useState } from "react";

/**
 * The festival rail: the home-page rail dresses itself for the festival that is
 * on — a marigold toran for Navratri, lanterns and lights for Diwali, kites for
 * Uttarayan, gulal for Holi, fairy lights for Christmas and New Year — and
 * changes its heading to match. It runs by the calendar, so the owner does
 * nothing.
 *
 * Fixed-date festivals repeat every year. Navratri, Diwali and Holi follow the
 * Hindu calendar, so their windows are listed per year (a few days before, up
 * to the day after). Check new years' dates against a Panchang before adding.
 */

export type FestivalId = "navratri" | "diwali" | "uttarayan" | "holi" | "lights";

export type Festival = { id: FestivalId; eyebrow: string; heading: string; caption: string };

export const FESTIVALS: Record<FestivalId, Festival> = {
  navratri: { id: "navratri", eyebrow: "Navratri edit", heading: "Nine nights, nine looks", caption: "Garba-ready pieces for the whole family." },
  diwali: { id: "diwali", eyebrow: "Diwali edit", heading: "Dressed for Diwali", caption: "New clothes for the festival of lights." },
  uttarayan: { id: "uttarayan", eyebrow: "Uttarayan edit", heading: "Up on the terrace", caption: "Easy, warm pieces for a day of kites." },
  holi: { id: "holi", eyebrow: "Holi edit", heading: "Ready for the colours", caption: "Whites and easy cottons for Dhuleti." },
  lights: { id: "lights", eyebrow: "Season of lights", heading: "Gifts on the rail", caption: "Wrap up something new for someone you love." },
};

/** [festival, first day, last day] as YYYY-MM-DD, inclusive. */
const DATED: [FestivalId, string, string][] = [
  // This season the owner started Uttarayan early, straight after Christmas.
  ["uttarayan", "2026-12-25", "2027-01-16"],
  ["holi", "2027-03-15", "2027-03-23"],
  ["navratri", "2027-09-27", "2027-10-10"],
  ["diwali", "2027-10-20", "2027-11-02"],
  ["holi", "2028-03-04", "2028-03-12"],
  ["navratri", "2028-09-15", "2028-09-28"],
  ["diwali", "2028-10-08", "2028-10-21"],
  ["navratri", "2026-10-08", "2026-10-21"],
  ["diwali", "2026-10-28", "2026-11-12"],
];

function ymd(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Which festival the shop is dressed for on this day, if any. */
export function festivalOn(date: Date): Festival | null {
  const day = ymd(date);
  const dated = DATED.find(([, first, last]) => day >= first && day <= last);
  if (dated) return FESTIVALS[dated[0]];
  const monthDay = day.slice(5);
  if (monthDay >= "01-10" && monthDay <= "01-16") return FESTIVALS.uttarayan;
  if (monthDay >= "12-20" || monthDay <= "01-02") return FESTIVALS.lights;
  return null;
}

const PREVIEW_KEY = "rc-festival-preview";

/**
 * The festival to dress the site for, worked out in the browser. Add
 * `?festival=uttarayan` (or navratri, diwali, holi, lights, none) to any
 * address to preview one; the choice is kept for the rest of the visit, and
 * `?festival=today` goes back to the calendar.
 */
export function currentFestivalId(): FestivalId | null {
  try {
    const asked = new URLSearchParams(window.location.search).get("festival");
    if (asked === "today") sessionStorage.removeItem(PREVIEW_KEY);
    else if (asked === "none" || (asked && asked in FESTIVALS)) sessionStorage.setItem(PREVIEW_KEY, asked);
    const preview = sessionStorage.getItem(PREVIEW_KEY);
    if (preview === "none") return null;
    if (preview && preview in FESTIVALS) return preview as FestivalId;
  } catch {
    // Storage blocked: fall back to the calendar.
  }
  return festivalOn(new Date())?.id ?? null;
}

/**
 * Runs in <head> before the page paints, so the very first loading screen is
 * already dressed: it sets `<html data-festival="…">`, which the CSS reads.
 * It is the same logic as `currentFestivalId`, written out by hand.
 */
export const FESTIVAL_BOOT_SCRIPT = `(function(){try{var F=${JSON.stringify(Object.keys(FESTIVALS))},D=${JSON.stringify(DATED)};var q=new URLSearchParams(location.search).get("festival"),k="${PREVIEW_KEY}";if(q==="today")sessionStorage.removeItem(k);else if(q==="none"||F.indexOf(q)>=0)sessionStorage.setItem(k,q);var p=sessionStorage.getItem(k),id=null;if(p&&p!=="none"&&F.indexOf(p)>=0)id=p;else if(p!=="none"){var n=new Date(),z=function(v){return(v<10?"0":"")+v},d=n.getFullYear()+"-"+z(n.getMonth()+1)+"-"+z(n.getDate()),m=d.slice(5);for(var i=0;i<D.length;i++)if(d>=D[i][1]&&d<=D[i][2])id=D[i][0];if(!id&&m>="01-10"&&m<="01-16")id="uttarayan";if(!id&&(m>="12-20"||m<="01-02"))id="lights"}if(id)document.documentElement.setAttribute("data-festival",id)}catch(e){}})();`;

/** Today's festival (or the one being previewed), read in the browser. */
export function useFestival() {
  const [festival, setFestival] = useState<Festival | null>(null);
  useEffect(() => {
    // Reading the date and address only in the browser keeps server and client HTML identical.
    const id = currentFestivalId();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFestival(id ? FESTIVALS[id] : null);
    if (id) document.documentElement.setAttribute("data-festival", id);
    else document.documentElement.removeAttribute("data-festival");
  }, []);
  return festival;
}
