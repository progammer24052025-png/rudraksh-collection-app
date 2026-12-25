"use client";

import { useSyncExternalStore } from "react";

/**
 * The family bag: a family shop's shoppers buy for several people at once, so
 * each piece in the bag can be marked for someone ("Papa", "Beti"…), the bag
 * shows one pocket per person, and each person's sizes are remembered for next
 * time. Kept on the shopper's own device only; nothing here is sent anywhere.
 */

export type FamilyMember = { id: string; name: string };

type FamilyState = {
  people: FamilyMember[];
  /** Bag line key (`productId|size|color`) → person id. */
  lines: Record<string, string>;
  /** Person id → size group (usually the category) → last size bought. */
  sizes: Record<string, Record<string, string>>;
};

/** Names a family shop hears at the counter every day, offered as one-tap choices. */
export const FAMILY_SUGGESTIONS = ["Me", "Papa", "Mummy", "Beta", "Beti", "Dada", "Dadi", "Bhai", "Didi", "Baby"];

const KEY = "rudraksh-family";
const EMPTY: FamilyState = { people: [], lines: {}, sizes: {} };

let state: FamilyState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null") as Partial<FamilyState> | null;
    if (saved && Array.isArray(saved.people)) {
      state = {
        people: saved.people.filter((person) => person && typeof person.id === "string" && typeof person.name === "string").slice(0, 12),
        lines: typeof saved.lines === "object" && saved.lines ? saved.lines : {},
        sizes: typeof saved.sizes === "object" && saved.sizes ? saved.sizes : {},
      };
    }
  } catch {
    state = EMPTY;
  }
}

function commit(next: FamilyState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: the family still works for this visit.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    loaded = false;
    load();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function snapshot() {
  load();
  return state;
}

/** Tidy a typed name: trimmed, single spaces, first letter capital, at most 20 characters. */
function cleanName(name: string) {
  const tidy = name.replace(/\s+/g, " ").trim().slice(0, 20);
  return tidy ? tidy.charAt(0).toUpperCase() + tidy.slice(1) : "";
}

export function addPerson(name: string): FamilyMember | null {
  const clean = cleanName(name);
  if (!clean) return null;
  const existing = state.people.find((person) => person.name.toLowerCase() === clean.toLowerCase());
  if (existing) return existing;
  if (state.people.length >= 12) return null;
  const person = { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, name: clean };
  commit({ ...state, people: [...state.people, person] });
  return person;
}

export function removePerson(id: string) {
  const lines = Object.fromEntries(Object.entries(state.lines).filter(([, person]) => person !== id));
  const sizes = { ...state.sizes };
  delete sizes[id];
  commit({ people: state.people.filter((person) => person.id !== id), lines, sizes });
}

/**
 * Marks a bag line for someone (or nobody), and remembers that person's size
 * for this kind of piece so it can be picked for them next time.
 */
export function assignLine(lineKey: string, personId: string | null, sizeGroup?: string) {
  const lines = { ...state.lines };
  const sizes = { ...state.sizes };
  if (personId) {
    lines[lineKey] = personId;
    const size = lineKey.split("|")[1];
    if (sizeGroup && size && size !== "Free Size") sizes[personId] = { ...(sizes[personId] ?? {}), [sizeGroup]: size };
  } else {
    delete lines[lineKey];
  }
  commit({ ...state, lines, sizes });
}

/** Drops assignments for lines no longer in the bag, so old pieces do not reappear in a pocket. */
export function pruneLines(liveKeys: string[]) {
  const live = new Set(liveKeys);
  const stale = Object.keys(state.lines).filter((key) => !live.has(key));
  if (!stale.length) return;
  const lines = { ...state.lines };
  stale.forEach((key) => delete lines[key]);
  commit({ ...state, lines });
}

/** Which sizes are remembered together: the piece's category (a child's shirt size is not their trouser size). */
export function sizeGroupFor(product: { category_slug?: string | null }) {
  return product.category_slug || "all";
}

export function useFamily() {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}
