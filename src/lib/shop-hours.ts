/**
 * Live shop status from the opening hours typed in Admin → Settings, e.g.
 * "Mon – Sat: 10:00 AM – 8:00 PM", "Mon–Sat: 10 AM – 9 PM · Sun: 11 AM – 6 PM"
 * or "Mon–Sat 10am–9pm, Sun closed". Read in India time, whatever the
 * visitor's own clock says. If any part cannot be understood, no status is
 * shown rather than a wrong one.
 */

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Window = { open: number; close: number };
/** One entry per weekday (Sunday first): its opening window, or null when closed. */
export type ShopHours = (Window | null)[];

const dayIndex = (word: string) => DAYS.indexOf(word.slice(0, 3).toLowerCase());

function minutes(hour: string, minute: string | undefined, half: string | undefined) {
  const h = half ? (Number(hour) % 12) + (half.toLowerCase() === "pm" ? 12 : 0) : Number(hour);
  return h * 60 + Number(minute ?? 0);
}

/** The days a part of the text names: "Mon – Sat", "Sunday", or none (meaning every day). */
function daysOf(part: string): number[] | "all" {
  const range = part.match(/\b([a-z]{3,9})\s*(?:–|—|-|to)\s*([a-z]{3,9})\b/i);
  if (range && dayIndex(range[1]) >= 0 && dayIndex(range[2]) >= 0) {
    const days: number[] = [];
    for (let day = dayIndex(range[1]); ; day = (day + 1) % 7) {
      days.push(day);
      if (day === dayIndex(range[2])) break;
    }
    return days;
  }
  const named = [...part.matchAll(/\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/gi)].map((match) => dayIndex(match[1]));
  return named.length ? named : "all";
}

export function parseHours(text: string | null | undefined): ShopHours | null {
  if (!text?.trim()) return null;
  const week: ShopHours = Array(7).fill(null);
  // "·", ";", "|", new lines, or a comma before a day name separate the parts.
  const parts = text
    .split(/[·;|\n]|,(?=\s*(?:sun|mon|tue|wed|thu|fri|sat))/i)
    .map((part) => part.trim())
    .filter(Boolean);
  for (const part of parts) {
    const days = daysOf(part);
    const list = days === "all" ? [0, 1, 2, 3, 4, 5, 6] : days;
    if (/closed|holiday|\boff\b/i.test(part)) {
      // "Closed for renovation" names no day: too unsure to show anything.
      if (days === "all") return null;
      for (const day of list) week[day] = null;
      continue;
    }
    const times = [...part.matchAll(/(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/gi)].filter((match) => match[3] || match[2]);
    if (times.length < 2) return null;
    const open = minutes(times[0][1], times[0][2], times[0][3]);
    const close = minutes(times[1][1], times[1][2], times[1][3]);
    if (!(close > open)) return null;
    for (const day of list) week[day] = { open, close };
  }
  return week.some(Boolean) ? week : null;
}

function clock(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  const suffix = h >= 12 ? "PM" : "AM";
  const twelve = h % 12 || 12;
  return m ? `${twelve}:${String(m).padStart(2, "0")} ${suffix}` : `${twelve} ${suffix}`;
}

/** "Open now · till 8 PM", "Closed · opens 10 AM tomorrow", … in India time. */
export function shopStatus(hours: ShopHours, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const day = dayIndex(parts.find((part) => part.type === "weekday")?.value ?? "");
  const minute = Number(parts.find((part) => part.type === "hour")?.value ?? 0) * 60 + Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  if (day < 0) return null;

  const today = hours[day];
  if (today && minute >= today.open && minute < today.close) {
    const left = today.close - minute;
    return { open: true, label: left <= 45 ? `Open · closes in ${left} min` : `Open now · till ${clock(today.close)}` };
  }
  if (today && minute < today.open) return { open: false, label: `Closed · opens ${clock(today.open)} today` };
  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const next = hours[(day + ahead) % 7];
    if (next) return { open: false, label: `Closed · opens ${clock(next.open)} ${ahead === 1 ? "tomorrow" : DAY_NAMES[(day + ahead) % 7]}` };
  }
  return null;
}
