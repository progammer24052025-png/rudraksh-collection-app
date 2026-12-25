import type { Product } from "@/lib/store-data";

const FRESH_DAYS = 14;

/**
 * The pieces the home page puts on show: in stock, with a photo. Pieces ticked
 * "New arrival" in admin come first, then anything added in the last two
 * weeks, then the newest of the rest — so the window and the counter change
 * by themselves as stock comes in. `fresh` says whether they are genuinely
 * new, so the page never calls old stock "just in".
 */
export function newPieces(products: Product[], count: number) {
  const newest = (a: Product, b: Product) => (b.created_at || "").localeCompare(a.created_at || "");
  const cutoff = Date.now() - FRESH_DAYS * 86_400_000;
  const isRecent = (product: Product) => {
    const added = Date.parse(product.created_at || "");
    return Number.isFinite(added) && added >= cutoff;
  };
  const ready = products.filter((product) => product.images.length > 0 && product.stock > 0);
  const ticked = ready.filter((product) => product.is_new).sort(newest);
  const recent = ready.filter((product) => !product.is_new && isRecent(product)).sort(newest);
  const fresh = [...ticked, ...recent];
  const rest = ready.filter((product) => !product.is_new && !isRecent(product)).sort(newest);
  return { pieces: [...fresh, ...rest].slice(0, count), fresh: fresh.length > 0, freshCount: fresh.length };
}
