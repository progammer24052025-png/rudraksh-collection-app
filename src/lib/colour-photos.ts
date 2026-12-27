import type { Product, ProductColor } from "@/lib/types";

type WithPhotos = Pick<Product, "images"> & { colors?: ProductColor[] | null };

/** The colour on a product with this name, if any (names compared loosely). */
export function colourNamed(product: WithPhotos, name?: string | null): ProductColor | undefined {
  const wanted = (name ?? "").trim().toLowerCase();
  if (!wanted) return undefined;
  return (product.colors ?? []).find((colour) => colour.name.trim().toLowerCase() === wanted);
}

/**
 * The photos to show for a product in a colour: that colour's own photos when
 * the shop has added some, otherwise the product's main photos. So a colour
 * without photos never shows an empty gallery.
 */
export function photosFor(product: WithPhotos, colourName?: string | null): string[] {
  const own = (colourNamed(product, colourName)?.images ?? []).filter(Boolean);
  return own.length ? own : product.images ?? [];
}

/** The first photo for a product in a colour: for the bag, cart and orders. */
export function coverFor(product: WithPhotos, colourName?: string | null): string {
  return photosFor(product, colourName)[0] ?? "";
}

/** Whether any colour of this product has photos of its own. */
export function hasColourPhotos(product: WithPhotos): boolean {
  return (product.colors ?? []).some((colour) => (colour.images ?? []).some(Boolean));
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim() !== "") : [];

/**
 * Makes a product record from the database safe to show. The database drops
 * empty lists, so a product saved with no main photos (say, only colour
 * photos) comes back with no `images` at all, and anything reading
 * `images[0]` would crash the page. Lists always come back as lists, and
 * with `fallbackPhotos` (the shop's view) a product with no main photos shows
 * the first photo of each colour instead. Admin reads keep the raw photos so
 * a save never copies colour photos into the main ones.
 */
export function safeProduct<T extends Partial<Product>>(product: T, options: { fallbackPhotos?: boolean } = {}): T & Product {
  const colors = (Array.isArray(product.colors) ? product.colors : [])
    .filter((colour): colour is ProductColor => Boolean(colour && typeof colour.name === "string"))
    .map((colour) => ({ ...colour, images: strings(colour.images) }));
  let images = strings(product.images);
  if (!images.length && options.fallbackPhotos !== false) {
    images = colors.map((colour) => colour.images[0]).filter(Boolean);
  }
  return {
    ...product,
    images,
    colors,
    sizes: strings(product.sizes),
    ...(product.tags !== undefined ? { tags: strings(product.tags) } : {}),
  } as T & Product;
}
