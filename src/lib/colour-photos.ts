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
