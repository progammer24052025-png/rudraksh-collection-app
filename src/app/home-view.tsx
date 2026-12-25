"use client";

import Link from "next/link";
import Image from "@/components/store-image";
import { useState, useEffect, useRef } from "react";
import { ArrowRight, MapPin, Phone, Clock, Sparkles, Heart, Truck, Shield, RotateCcw } from "lucide-react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart-context";
import { ScrollStory } from "@/components/scroll-story";
import { effectivePrice, fetchProducts, formatPrice, type Product } from "@/lib/store-data";
import { ShopByCategory } from "@/components/shop-by-category";
import { ShopWindow } from "@/components/home/shop-window";
import { CounterStack } from "@/components/home/counter-stack";
import { FestivalStage } from "@/components/home/festival-stage";
import { useStore } from "@/lib/store-context";
import { OffersBanner } from "@/components/kit/offers-banner";
import { BrandCarousel } from "@/components/brand-carousel";
import { ClothingRailHero, useClothItems, type RailGarment } from "@/components/ui/product-rail-gallery";
import { useFestival } from "@/lib/festivals";
import { MirrorLook, type MirrorPiece } from "@/components/mirror-look";
import { subscribeBanners, isBannerLive } from "@/lib/firebase";
import type { Banner } from "@/lib/types";
import type { GoogleRating } from "@/lib/server/google-rating";
import { StarRating } from "@/components/star-rating";

/**
 * Reference #10 — Offers banner. Rendered from Admin → Banners, so an empty
 * admin means no banner rather than invented copy or a phantom code.
 */
function BannerSection() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => subscribeBanners(setBanners), []);

  const banner = banners
    .filter((row) => isBannerLive(row) && (row.placement === "home_offers" || row.placement === "announcement"))
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))[0];

  const wanted = banner?.product_ids ?? [];

  useEffect(() => {
    if (!banner) return;
    fetchProducts({ limit: 8 })
      .then((result) => {
        const chosen = wanted.length
          ? result.products.filter((product) => wanted.includes(product.id))
          : result.products.filter((product) => product.is_featured);
        setProducts(chosen.length ? chosen : result.products.slice(0, 4));
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banner?.id]);

  if (!banner) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
      <OffersBanner
        eyebrow="Offer"
        title={banner.title}
        description={banner.subtitle}
        code={banner.code}
        ctaHref={banner.link || "/offers"}
        ctaLabel="See all offers"
        products={products.map((product) => ({
          id: product.id,
          name: product.name,
          subtitle: product.brand_name,
          price: effectivePrice(product),
          image: product.images[0] ?? "",
          href: `/products/${product.id}`,
        }))}
      />
    </section>
  );
}

/** The clothing rail — browse new arrivals as pieces hanging on a rack. */
function NewOnTheRail({ products }: { products: Product[] }) {
  // Products ticked "New arrival" in admin hang first (newest first); the rail
  // is topped up with the latest additions only when fewer than three are ticked.
  const newest = (a: Product, b: Product) => (b.created_at || "").localeCompare(a.created_at || "");
  const withPhotos = products.filter((product) => product.images.length > 0);
  const ticked = withPhotos.filter((product) => product.is_new).sort(newest);
  const others = withPhotos.filter((product) => !product.is_new).sort(newest);
  const ordered = ticked.length >= 3 ? ticked : [...ticked, ...others];
  const required = new Set(ticked.map((product) => product.id));
  const candidates: RailGarment[] = ordered
    .slice(0, 16)
    .map((product) => ({
      id: product.id,
      name: product.name,
      description: product.brand_name ? `${product.brand_name} · ${formatPrice(effectivePrice(product))}` : formatPrice(effectivePrice(product)),
      image: product.images[0],
      altImages: product.images.slice(1, 3),
      cutout: product.image_cutout ?? undefined,
      tag: formatPrice(effectivePrice(product)),
      href: `/products/${product.id}`,
      details: [product.brand_name, product.category_name, product.fabric].filter((value): value is string => Boolean(value)),
    }));
  // More candidates than slots: pieces whose photos cannot be separated (lifestyle shots)
  // are skipped, so everything on the rail hangs as cloth.
  const cloth = useClothItems(candidates, 6, 2, required);
  const festival = useFestival();

  if (candidates.length === 0) return null;
  if (!cloth.ready) {
    return (
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8" aria-busy="true">
        <div className="boutique-wall h-[460px] animate-pulse rounded-[28px]" />
        <span className="sr-only">Loading new arrivals</span>
      </section>
    );
  }
  if (cloth.items.length === 0) return null;

  // The mirror under the rail: the same clean pieces, ready to try together.
  const byId = new Map(products.map((product) => [product.id, product]));
  const mirrorPieces: MirrorPiece[] = cloth.items.flatMap((item) => {
    const product = byId.get(item.id);
    if (!product || !item.cutout || product.stock <= 0) return [];
    return [{ id: product.id, productId: product.id, name: product.name, image: item.cutout, price: effectivePrice(product), sizes: product.sizes, colour: product.colors[0]?.name ?? "" }];
  });

  return (
    <section className="mx-auto max-w-7xl space-y-6 px-4 pt-10 sm:px-6 lg:px-8">
      <ClothingRailHero
        className="rounded-[28px] shadow-[var(--shadow-soft)] ring-1 ring-[#7a5c2e]/15"
        hanger="wood"
        festival={festival?.id}
        eyebrow={festival?.eyebrow ?? "New this week"}
        heading={festival?.heading ?? "New on the rail"}
        caption={festival?.caption ?? "Move along the rail, or open a piece to shop it."}
        items={cloth.items}
        action={
          <Button asChild size="lg" className="gap-2 px-8">
            <Link href="/products">Shop all pieces <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        }
      />
      <MirrorLook pieces={mirrorPieces} />
    </section>
  );
}

function FeaturedProducts({ products }: { products: Product[] }) {
  const featured = products.filter(p => p.is_featured).slice(0, 8);
  const display = featured.length >= 4 ? featured : products.slice(0, 8);

  if (display.length === 0) return null;

  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-reveal className="mb-12 flex items-end justify-between">
          <div>
            <p className="eyebrow eyebrow-start">New Arrivals</p>
            <h2 className="mt-3 font-serif text-3xl font-medium sm:text-[2.6rem]">Fresh for This Season</h2>
          </div>
          <Button asChild variant="outline" className="hidden gap-1 sm:flex">
            <Link href="/products">
              View All <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
          {display.map((product, idx) => (
            <ProductCard key={product.id} product={product} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}

function QualityStory() {
  return (
    <section className="paper-grain bg-cream py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div data-reveal>
            <p className="eyebrow eyebrow-start">Our Promise</p>
            <h2 className="mt-3 font-serif text-3xl font-medium leading-snug sm:text-[2.6rem]">
              Comfort They Forget They&apos;re Wearing
            </h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">
              Every piece in our collection is chosen with one thing in mind: how it feels to
              wear. Soft fabrics, thoughtful fits and easy care — for a busy workday, a family
              function or a child who never sits still.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-6">
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-card shadow-[var(--shadow-soft)] ring-1 ring-brass/40">
                  <Heart className="h-6 w-6 text-bead" />
                </div>
                <p className="mt-3 text-sm font-medium">Gentle Fabrics</p>
              </div>
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-card shadow-[var(--shadow-soft)] ring-1 ring-brass/40">
                  <Sparkles className="h-6 w-6 text-bead" />
                </div>
                <p className="mt-3 text-sm font-medium">Thoughtful Design</p>
              </div>
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-card shadow-[var(--shadow-soft)] ring-1 ring-brass/40">
                  <Shield className="h-6 w-6 text-bead" />
                </div>
                <p className="mt-3 text-sm font-medium">Trusted Brands</p>
              </div>
            </div>
          </div>
          <div data-parallax="0.15" className="relative aspect-[4/5] overflow-hidden rounded-[28px] bg-muted shadow-[var(--shadow-lift)] ring-8 ring-card">
            <Image
              src="https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?w=700&h=900&fit=crop"
              alt="Clothing detail"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function StoreVisit() {
  const storeConfig = useStore();
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-reveal className="boutique-wall mx-auto max-w-5xl rounded-[28px] px-6 py-14 text-center ring-1 ring-[#7a5c2e]/15 sm:px-14">
          <p className="eyebrow">Visit Us</p>
          <h2 className="mt-3 font-serif text-3xl font-medium sm:text-[2.6rem]">See It, Feel It, Love It</h2>
          <p className="mt-4 text-muted-foreground">
            Visit our store in {storeConfig.location} to explore the full collection in person.
          </p>
          {/* Plain words about the shop: what search engines read to decide which
              local searches it answers. Kept true and specific, not keyword-stuffed. */}
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {storeConfig.name} is a family clothing shop in {storeConfig.city}, Gujarat, near
            Khodiyar Nagar on New VIP Road. We stock men&apos;s wear, women&apos;s wear, and boys&apos;,
            girls&apos; and baby clothes — everyday, casual and festive ethnic outfits — from trusted
            Indian brands. Order online with cash on delivery, or come in to try sizes.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-sm font-semibold text-foreground/80">
            <span className="flex items-center gap-1.5 rounded-full bg-card/80 px-3.5 py-1.5 ring-1 ring-border">
              <MapPin className="h-4 w-4 text-brass-ink" /> {storeConfig.location}
            </span>
            {storeConfig.openingHours && (
              <span className="flex items-center gap-1.5 rounded-full bg-card/80 px-3.5 py-1.5 ring-1 ring-border">
                <Clock className="h-4 w-4 text-brass-ink" /> {storeConfig.openingHours}
              </span>
            )}
            {storeConfig.phone && (
              <a href={`tel:${storeConfig.phone}`} className="flex items-center gap-1.5 rounded-full bg-card/80 px-3.5 py-1.5 ring-1 ring-border hover:text-bead">
                <Phone className="h-4 w-4 text-brass-ink" /> {storeConfig.phone}
              </a>
            )}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg" className="px-8">
              <Link href="/visit">Plan Your Visit</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="px-8">
              <Link href="/directions">Get Directions</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function TrustBar({ googleRating }: { googleRating: GoogleRating | null }) {
  const storeConfig = useStore();
  const items = [
    { icon: Truck, label: "Free Shipping", detail: `Orders above ₹${storeConfig.freeShippingThreshold}` },
    { icon: RotateCcw, label: "Easy Returns", detail: `${storeConfig.returnWindowDays}-day return policy` },
    { icon: Shield, label: "Secure Checkout", detail: storeConfig.codAvailable ? "COD & online payment" : "Online payment" },
  ];

  return (
    <section className="border-t border-border bg-card py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-stagger className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent ring-1 ring-brass/30">
                <item.icon className="h-5 w-5 text-brass-ink" />
              </div>
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                <p className="text-xs text-muted-foreground">{item.detail}</p>
              </div>
            </div>
          ))}
          {googleRating ? (
            // Live from Google, refreshed every couple of hours; links to the reviews.
            <a
              href={googleRating.mapsUrl ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2 transition-colors hover:border-foreground/30"
              aria-label={`Rated ${googleRating.rating.toFixed(1)} out of 5 from ${googleRating.count} Google reviews. Read them on Google Maps.`}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-base font-semibold">
                {googleRating.rating.toFixed(1)}
              </div>
              <div>
                <StarRating value={googleRating.rating} size={13} />
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {googleRating.count.toLocaleString("en-IN")} reviews on{" "}
                  <span className="font-medium text-foreground">Google Maps</span>
                </p>
              </div>
            </a>
          ) : (
            <Link href="/visit" className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted">
                <MapPin className="h-5 w-5 text-foreground/60" />
              </div>
              <div>
                <p className="text-sm font-medium">Visit our store</p>
                <p className="text-xs text-muted-foreground">{storeConfig.city} — come and try sizes</p>
              </div>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function HomePageContent({ googleRating }: { googleRating: GoogleRating | null }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const festival = useFestival();

  useEffect(() => {
    // The whole live catalogue: the window, the counter and the rail need every
    // ticked new arrival, not just the latest few products.
    fetchProducts()
      .then((result) => setProducts(result.products))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <ScrollStory>
        <main id="main">
          {/* Festival days put the festival stage at the top; every other day, the shop window. */}
          {festival ? <FestivalStage festival={festival} products={products} /> : <ShopWindow products={products} loading={loading} />}
          <CounterStack products={products} />
          <BannerSection />
          <NewOnTheRail products={products} />
          <BrandCarousel />
          <ShopByCategory products={products} />
          <FeaturedProducts products={products} />
          <QualityStory />
          <StoreVisit />
          <TrustBar googleRating={googleRating} />
        </main>
      </ScrollStory>
      <Footer />
    </div>
  );
}

export function HomeView({ googleRating = null }: { googleRating?: GoogleRating | null }) {
  return <HomePageContent googleRating={googleRating} />;
}
