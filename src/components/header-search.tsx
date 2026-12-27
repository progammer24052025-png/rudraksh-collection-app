"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock, Search, X } from "lucide-react";

import Image from "@/components/store-image";
import { fetchCategories } from "@/lib/firebase";
import { normaliseCategory, topLevelCategories, childrenOf, buildSeedCategories } from "@/lib/categories";
import { effectivePrice, fetchProducts, formatPrice, type Product } from "@/lib/store-data";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

const RECENT_KEY = "rudraksh-recent-searches";

function readRecent(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(list) ? list.filter((item) => typeof item === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(query: string) {
  try {
    const next = [query, ...readRecent().filter((item) => item.toLowerCase() !== query.toLowerCase())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // Storage off: recent searches are a nicety.
  }
}

/** Ranks a product for a query: name start beats name match beats brand or category match. */
function score(product: Product, words: string[]) {
  const name = product.name.toLowerCase();
  const rest = `${product.brand_name ?? ""} ${product.category_name ?? ""} ${(product.tags ?? []).join(" ")}`.toLowerCase();
  let total = 0;
  for (const word of words) {
    if (name.startsWith(word)) total += 6;
    else if (name.includes(` ${word}`)) total += 4;
    else if (name.includes(word)) total += 3;
    else if (rest.includes(word)) total += 2;
    else return 0;
  }
  return total + (product.stock > 0 ? 1 : 0);
}

/**
 * The header search: always on show (a visible field gets used far more than
 * an icon), cycling through real things to look for, with recent searches and
 * live results — photo, name and price — as the shopper types. Uses the cached
 * catalogue, so typing costs no database reads.
 */
export function HeaderSearch({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [hint, setHint] = useState(0);
  const [cursor, setCursor] = useState(-1);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // The catalogue is loaded straight away (it is cached, so this costs no
  // database reads): the hints in the field are made from what is in stock.
  useEffect(() => {
    fetchProducts().then((result) => setProducts(result.products)).catch(() => setProducts([]));
  }, []);

  // Load the categories the first time the field is used.
  useEffect(() => {
    if (!focused) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setRecent(readRecent());
    if (!products) fetchProducts().then((result) => setProducts(result.products)).catch(() => setProducts([]));
    if (!categories)
      fetchCategories()
        .then((list) => setCategories(list.length ? list.map(normaliseCategory) : buildSeedCategories()))
        .catch(() => setCategories(buildSeedCategories()));
  }, [focused, products, categories]);

  const inStock = useMemo(() => (products ?? []).filter((product) => product.stock > 0), [products]);

  // The words cycling in the field: real pieces in stock (newest first, in
  // plain words like "cotton pant"), taking turns with the brands on the
  // shelves. Nothing made up, and nothing the shop does not have.
  const hints = useMemo(() => {
    const shop = "rudraksh";
    const pieces: string[] = [];
    const brands: string[] = [];
    const seen = new Set<string>();
    const add = (list: string[], text: string | undefined) => {
      const clean = text?.replace(/\s+/g, " ").trim();
      if (!clean || clean.length > 26 || clean.toLowerCase().includes(shop) || seen.has(clean.toLowerCase())) return;
      seen.add(clean.toLowerCase());
      list.push(clean);
    };
    const newest = [...inStock].sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
    for (const product of newest) {
      // Drop a leading brand name from the piece's name: "Amul Macho gents underwear" → "gents underwear".
      let name = product.name;
      const brand = product.brand_name?.trim();
      for (const word of [brand, ...(brand?.split(/\s+/) ?? [])]) {
        if (word && name.toLowerCase().startsWith(word.toLowerCase() + " ")) name = name.slice(word.length + 1);
      }
      add(pieces, name.toLowerCase());
      add(brands, brand);
    }
    const mixed: string[] = [];
    for (let i = 0; mixed.length < 10 && (i < pieces.length || i < brands.length); i++) {
      if (pieces[i]) mixed.push(pieces[i]);
      if (brands[i] && i % 2 === 0) mixed.push(brands[i]);
    }
    return mixed.slice(0, 10);
  }, [inStock]);


  // Cycle the hint while the field is empty.
  useEffect(() => {
    if (query) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setHint((value) => value + 1), 2600);
    return () => window.clearInterval(timer);
  }, [query]);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = useMemo(() => {
    if (!products || !words.length) return [];
    return products
      .map((product) => ({ product, rank: score(product, words) }))
      .filter((entry) => entry.rank > 0)
      .sort((a, b) => b.rank - a.rank)
      .slice(0, 5)
      .map((entry) => entry.product);
    // words is derived from query
     
  }, [products, query]);
  const matchingCategories = useMemo(() => {
    if (!categories) return [];
    if (!words.length) {
      const roots = topLevelCategories(categories);
      const seen = new Set<string>();
      return [...roots, ...roots.flatMap((root) => childrenOf(categories, root.slug))]
        .filter((category) => !seen.has(category.name.toLowerCase()) && seen.add(category.name.toLowerCase()))
        .slice(0, 9);
    }
    return categories.filter((category) => words.every((word) => category.name.toLowerCase().includes(word))).slice(0, 6);
     
  }, [categories, query]);

  const go = (href: string, remember?: string) => {
    if (remember) saveRecent(remember);
    setFocused(false);
    setQuery("");
    inputRef.current?.blur();
    onNavigate?.();
    router.push(href);
  };
  const searchAll = (text = query) => {
    const clean = text.trim();
    if (clean) go(`/products?search=${encodeURIComponent(clean)}`, clean);
  };

  // Options the arrow keys move through: each result, then "see all".
  const options = [...results.map((product) => `/products/${product.slug}`), ...(words.length ? ["__all"] : [])];

  const open = focused;
  const placeholder = hints.length ? hints[hint % hints.length] : "";

  return (
    <div
      ref={boxRef}
      className={cn("relative", className)}
      onBlur={(event) => {
        if (!boxRef.current?.contains(event.relatedTarget as Node)) setFocused(false);
      }}
    >
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const chosen = options[cursor];
          if (chosen && chosen !== "__all") go(chosen, query.trim());
          else searchAll();
        }}
        className={cn(
          "group flex h-10 items-center gap-2 rounded-full border bg-card/80 pl-3.5 pr-1.5 transition-[border-color,box-shadow,background-color]",
          open ? "border-brass bg-card shadow-[0_8px_24px_-14px_rgb(58_31_23/0.45)]" : "border-border hover:border-brass/60",
        )}
      >
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="relative min-w-0 flex-1">
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setCursor(-1);
            }}
            onFocus={() => setFocused(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setCursor((value) => Math.min(options.length - 1, value + 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setCursor((value) => Math.max(-1, value - 1));
              } else if (event.key === "Escape") {
                setFocused(false);
                inputRef.current?.blur();
              }
            }}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={cursor >= 0 ? `${listId}-${cursor}` : undefined}
            aria-label="Search the shop"
            className="h-9 w-full bg-transparent text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {!query && (
            <span aria-hidden className="pointer-events-none absolute inset-0 flex items-center overflow-hidden text-sm text-muted-foreground">
              {placeholder ? <>Search&nbsp;</> : "Search the shop"}
              <span key={placeholder} className="animate-in fade-in slide-in-from-bottom-2 truncate font-medium text-foreground/70 duration-500">
                {placeholder}
              </span>
              …
            </span>
          )}
        </div>
        {query ? (
          <button type="button" onClick={() => { setQuery(""); inputRef.current?.focus(); }} aria-label="Clear search" className="rounded-full p-1.5 text-muted-foreground hover:bg-accent">
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
        <button type="submit" aria-label="Search" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-focus-within:scale-105">
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>

      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Search suggestions"
          className="animate-in fade-in slide-in-from-top-1 absolute left-0 right-0 top-[calc(100%+8px)] z-50 xl:left-auto xl:w-[400px] overflow-hidden rounded-2xl border border-border bg-card shadow-[0_24px_50px_-20px_rgb(58_31_23/0.45)] duration-200"
        >
          {!words.length && recent.length > 0 && (
            <div className="border-b border-border p-3">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-brass-ink">Recent</p>
              <div className="flex flex-wrap gap-1.5">
                {recent.map((item) => (
                  <button key={item} type="button" onClick={() => searchAll(item)} className="flex items-center gap-1 rounded-full bg-accent/70 px-2.5 py-1 text-xs hover:bg-accent">
                    <Clock className="h-3 w-3 text-muted-foreground" /> {item}
                  </button>
                ))}
              </div>
            </div>
          )}

          {words.length > 0 && (
            <ul className="max-h-[50vh] overflow-y-auto p-1.5">
              {!products && <li className="px-3 py-4 text-sm text-muted-foreground">Looking…</li>}
              {products && results.length === 0 && <li className="px-3 py-4 text-sm text-muted-foreground">No pieces match “{query.trim()}” yet.</li>}
              {results.map((product, index) => (
                <li key={product.id} id={`${listId}-${index}`} role="option" aria-selected={cursor === index}>
                  <Link
                    href={`/products/${product.slug}`}
                    onClick={(event) => { event.preventDefault(); go(`/products/${product.slug}`, query.trim()); }}
                    onMouseEnter={() => setCursor(index)}
                    className={cn("flex items-center gap-3 rounded-xl p-2", cursor === index ? "bg-accent" : "hover:bg-accent/60")}
                  >
                    <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                      {product.images[0] ? <Image src={product.images[0]} alt="" fill sizes="40px" className="object-cover" /> : null}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-1 text-sm font-semibold">{product.name}</span>
                      <span className="line-clamp-1 text-[11px] text-muted-foreground">{[product.brand_name, product.category_name].filter(Boolean).join(" · ")}</span>
                    </span>
                    <span className="text-sm font-bold">{formatPrice(effectivePrice(product))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {matchingCategories.length > 0 && (
            <div className="border-t border-border p-3 first:border-t-0">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-brass-ink">{words.length ? "Categories" : "Browse"}</p>
              <div className="flex flex-wrap gap-1.5">
                {matchingCategories.map((category) => (
                  <button
                    key={category.slug}
                    type="button"
                    onClick={() => go(`/products?category=${category.slug}`)}
                    className="rounded-full border border-border px-2.5 py-1 text-xs font-medium hover:border-brass hover:text-foreground"
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {words.length > 0 && (
            <button
              type="button"
              id={`${listId}-${results.length}`}
              role="option"
              aria-selected={cursor === results.length}
              onClick={() => searchAll()}
              className={cn("flex w-full items-center justify-between border-t border-border px-4 py-3 text-sm font-semibold", cursor === results.length ? "bg-accent" : "hover:bg-accent/60")}
            >
              See everything for “{query.trim()}” <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
