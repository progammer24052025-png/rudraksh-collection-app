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

/**
 * Today's festival, read in the browser (the shopper's own date). Add
 * `?festival=navratri` (or diwali, uttarayan, holi, lights, none) to the address
 * to preview another one.
 */
export function useFestival() {
  const [festival, setFestival] = useState<Festival | null>(null);
  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get("festival");
    // Reading the date and address only in the browser keeps server and client HTML identical.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (preview === "none") setFestival(null);
    else if (preview && preview in FESTIVALS) setFestival(FESTIVALS[preview as FestivalId]);
    else setFestival(festivalOn(new Date()));
  }, []);
  return festival;
}
