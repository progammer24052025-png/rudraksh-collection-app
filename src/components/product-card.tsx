"use client";

import Link from "next/link";
import Image from "@/components/store-image";
import { Heart, ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { type Product, effectivePrice, formatPrice } from "@/lib/store-data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StarRating } from "@/components/star-rating";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/use-wishlist";
import { discountPercent, hasRating, isBestseller, isNewArrival, lowStockCount } from "@/lib/merch";
import { toast } from "sonner";
import { flyToBag } from "@/lib/fly-to-bag";

type ProductCardProps = {
  product: Product;
  index?: number;
};

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { addItem, openBag } = useCart();
  const { toggle, has } = useWishlist();
  const saved = has(product.id);
  const displayPrice = effectivePrice(product);
  const percentOff = discountPercent(product);
  const lowStock = lowStockCount(product);
  const inStock = product.stock > 0;
  // With several sizes a one-tap add would have to guess — and a guessed size is
  // a return. Those cards send the shopper to the product page to choose.
  const needsChoice = product.sizes.length > 1 || product.colors.length > 1;

  const handleWishlist = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    toggle(product.id);
    toast.success(saved ? "Removed from wishlist" : "Saved to wishlist");
  };

  const handleQuickAdd = (event: React.MouseEvent) => {
    if (needsChoice) return; // follow the link to the product page
    event.preventDefault();
    event.stopPropagation();
    const size = product.sizes[0] || "Free Size";
    const color = product.colors[0]?.name || "";
    addItem(product.id, size, color, 1);
    flyToBag(event.currentTarget.closest(".group")?.querySelector("img"));
    openBag(`${product.id}|${size}|${color}`);
  };

  // One status badge at most, so the photo stays the hero.
  const badge = percentOff > 0
    ? { label: `${percentOff}% off`, className: "bg-bead text-white" }
    : isBestseller(product)
      ? { label: "Bestseller", className: "bg-brass text-white" }
      : isNewArrival(product)
        ? { label: "New in", className: "bg-card text-foreground ring-1 ring-border" }
        : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.3) }}
      className="group relative"
    >
      <Link href={`/products/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-muted ring-1 ring-black/[0.04] transition-shadow duration-500 group-hover:shadow-[var(--shadow-lift)]">
          {product.images[0] ? (
            <Image
              src={product.images[0]}
              alt={product.name}
              fill
              className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
              // Some grids show one card per row on phones, so ask for a full-width
              // image there; a 50vw request came out visibly soft.
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 25vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">No image</div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#211a16]/35 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

          {badge && (
            <Badge className={`absolute left-3 top-3 border-0 px-2.5 py-1 shadow-sm ${badge.className}`}>{badge.label}</Badge>
          )}

          {/* Always visible on touch screens, where there is no hover. */}
          <Button
            variant="ghost"
            size="icon"
            className={`absolute right-2.5 top-2.5 h-9 w-9 rounded-full bg-white/90 shadow-sm backdrop-blur transition-[opacity,transform] hover:scale-105 hover:bg-white ${
              saved ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
            }`}
            onClick={handleWishlist}
            aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={saved}
          >
            <Heart className={`h-4 w-4 ${saved ? "fill-rose text-rose-ink" : ""}`} />
          </Button>

          {!inStock && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#211a16]/35 backdrop-grayscale">
              <span className="rounded-full bg-white/95 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.16em]">Sold out</span>
            </div>
          )}

          {inStock && (
            <>
              {/* Desktop: full-width button on hover. */}
              <Button
                size="sm"
                className="absolute bottom-3 left-3 right-3 hidden translate-y-3 bg-card text-foreground opacity-0 shadow-[var(--shadow-lift)] transition-[opacity,transform] duration-300 hover:bg-primary hover:text-primary-foreground group-hover:translate-y-0 group-hover:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 md:inline-flex"
                onClick={handleQuickAdd}
              >
                {needsChoice ? "Choose options" : "Quick Add"}
              </Button>
              {/* Touch: a round button that is always there. */}
              <Button
                size="icon"
                className="absolute bottom-2.5 right-2.5 h-10 w-10 rounded-full shadow-[var(--shadow-lift)] md:hidden"
                onClick={handleQuickAdd}
                aria-label={needsChoice ? `Choose options for ${product.name}` : `Add ${product.name} to cart`}
              >
                <ShoppingBag className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>

        <div className="mt-3.5 space-y-1 px-0.5">
          {product.brand_name && (
            <p className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-brass-ink">
              {product.brand_name}
            </p>
          )}
          <h3 className="line-clamp-2 font-sans text-[14px] font-semibold leading-snug tracking-normal text-foreground/90 transition-colors group-hover:text-bead">{product.name}</h3>
          {hasRating(product) && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <StarRating value={product.rating ?? 0} size={12} />
              <span>({product.rating_count})</span>
            </p>
          )}
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[15px] font-bold">{formatPrice(displayPrice)}</span>
            {percentOff > 0 && (
              <span className="text-[13px] text-muted-foreground line-through">
                {formatPrice(product.price)}
              </span>
            )}
            {percentOff > 0 && (
              <span className="text-[12px] font-bold text-success">Save {formatPrice(product.price - displayPrice)}</span>
            )}
          </div>
          {lowStock !== null && (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-bead"><span aria-hidden className="size-1.5 rounded-full bg-bead" />Only {lowStock} left</p>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
