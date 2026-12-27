import type { Metadata } from "next";

import { siteUrl, storeConfig } from "@/lib/config";
import { effectivePrice } from "@/lib/pricing";
import { getProductBySlug } from "@/lib/server/catalog";
import { colourNamed, photosFor } from "@/lib/colour-photos";
import type { Product } from "@/lib/types";

import { ProductDetailView } from "./product-detail";

type PageProps = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Photos as full web addresses (stored ones are /media/…), for search results. */
const shareableImages = (product: Product) =>
  (product.images ?? [])
    .map((image) => (/^https?:\/\//.test(image) ? image : image.startsWith("/") ? `${siteUrl}${image}` : ""))
    .filter(Boolean)
    .slice(0, 4);

const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

const summary = (product: Product) => {
  const text = (product.description || "").replace(/\s+/g, " ").trim();
  const fallback = `Shop ${product.name}${product.brand_name ? ` by ${product.brand_name}` : ""} at ${storeConfig.name}, ${storeConfig.city}. Cash on delivery and easy returns.`;
  return (text || fallback).slice(0, 160);
};

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const asked = (await searchParams).color;
  const colourParam = typeof asked === "string" ? asked : undefined;
  const product = await getProductBySlug(id);
  if (!product || product.status !== "active") {
    return { title: "Product not found", robots: { index: false, follow: true } };
  }

  const title = product.brand_name ? `${product.name} — ${product.brand_name}` : product.name;
  const description = summary(product);
  const slug = product.slug || id;
  const url = `/products/${slug}`;

  // What WhatsApp and Instagram show for a shared link: the photo in the
  // shared colour, the name with its price, and the offer and shop.
  const colour = colourNamed(product, colourParam);
  const price = effectivePrice(product);
  const off = product.price > price ? Math.round(((product.price - price) / product.price) * 100) : 0;
  const shareTitle = `${product.name}${colour ? ` in ${colour.name}` : ""} · ${rupees(price)}`;
  const shareDescription = [
    off > 0 ? `${off}% off (was ${rupees(product.price)})` : "",
    product.brand_name ?? "",
    `${storeConfig.name}, ${storeConfig.city}`,
    "Cash on delivery and easy returns",
  ]
    .filter(Boolean)
    .join(" · ");
  const shareUrl = colour ? `${url}?color=${encodeURIComponent(colour.name)}` : url;
  const hasPhoto = photosFor(product, colour?.name).length > 0;
  const version = encodeURIComponent(product.updated_at ?? "");
  const images = hasPhoto
    ? [
        {
          url: `${siteUrl}${url}/share-image?${colour ? `color=${encodeURIComponent(colour.name)}&` : ""}v=${version}`,
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: shareTitle,
        },
      ]
    : [];

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: shareTitle,
      description: shareDescription,
      url: shareUrl,
      type: "website",
      siteName: storeConfig.name,
      locale: "en_IN",
      images,
    },
    twitter: { card: images.length ? "summary_large_image" : "summary", title: shareTitle, description: shareDescription, images },
  };
}

/** schema.org Product data, so search results can show price, stock and rating. */
function productJsonLd(product: Product, slug: string) {
  const reviewed = (product.rating_count ?? 0) > 0 && typeof product.rating === "number";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: summary(product),
    image: shareableImages(product),
    sku: product.sku || undefined,
    brand: product.brand_name ? { "@type": "Brand", name: product.brand_name } : undefined,
    category: product.category_name || undefined,
    material: product.fabric || undefined,
    size: product.sizes?.length ? product.sizes : undefined,
    color: product.colors?.length ? product.colors.map((c) => c.name).filter(Boolean) : undefined,
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${slug}`,
      priceCurrency: "INR",
      price: effectivePrice(product),
      availability:
        product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: storeConfig.name },
      // Mirrors the published returns page (src/app/returns). Return fees are not stated
      // there for non-exchange returns, so they are left out rather than guessed.
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "IN",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: storeConfig.returnWindowDays,
        returnMethod: ["https://schema.org/ReturnByMail", "https://schema.org/ReturnInStore"],
      },
    },
    // Only real, verified-buyer ratings are published; none means no rating markup.
    aggregateRating: reviewed
      ? { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.rating_count }
      : undefined,
  };
}

/** Home › Shop › Collection › Product, so search results show the trail. */
function breadcrumbJsonLd(product: Product, slug: string) {
  const items = [
    { name: "Home", url: siteUrl },
    { name: "Shop", url: `${siteUrl}/products` },
    ...(product.category_slug && product.category_name
      ? [{ name: product.category_name, url: `${siteUrl}/products?category=${encodeURIComponent(product.category_slug)}` }]
      : []),
    { name: product.name, url: `${siteUrl}/products/${slug}` },
  ];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params;
  const product = await getProductBySlug(id);
  const structured =
    product && product.status === "active" ? productJsonLd(product, product.slug || id) : null;

  return (
    <>
      {structured && product && (
        <script
          type="application/ld+json"
          // `<` is escaped so product text can never close the script tag.
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([structured, breadcrumbJsonLd(product, product.slug || id)]).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <ProductDetailView slug={id} initialProduct={structured ? product : null} />
    </>
  );
}
