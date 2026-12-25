"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  Hand,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  ShoppingBag,
  Store,
  Tags,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";

import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { FloatingHoneycomb } from "@/components/floating-honeycomb";
import { BrandSeal } from "@/components/kit/brand-mark";
import { Button } from "@/components/ui/button";
import { fetchBrands } from "@/lib/firebase";
import { fetchProducts, formatPrice } from "@/lib/store-data";
import { useStore } from "@/lib/store-context";

type Moment = { key: string; icon: LucideIcon; word: string; title: string; text: string; href?: string; link?: string; tone: [string, string] };

const TONES: [string, string][] = [
  ["#3A1F17", "#F1E2C4"],
  ["#FFFFFF", "#3A1F17"],
  ["#B08D57", "#2C1A10"],
  ["#F4EEE5", "#7B3B2A"],
  ["#7B3B2A", "#FBF8F3"],
  ["#4F6146", "#F1F5EA"],
];

export default function StoryPage() {
  const store = useStore();
  const [brandCount, setBrandCount] = useState<number | null>(null);
  const [inStock, setInStock] = useState<number | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchBrands()
      .then((list) => !cancelled && setBrandCount(list.filter((brand) => brand.status !== "hidden").length))
      .catch(() => {});
    fetchProducts()
      .then(({ products }) => !cancelled && setInStock(products.filter((product) => product.stock > 0).length))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Every line here describes how the shop actually works (hours, policies, the
  // bag) from saved settings, so nothing is said on the owner's behalf.
  const moments = useMemo<Moment[]>(() => {
    const list: Omit<Moment, "tone">[] = [
      {
        key: "open",
        icon: Store,
        word: "Doors open",
        title: "The shutter goes up",
        text: store.confirmed.hours
          ? `${store.openingHours}. Come in, feel the fabric, try the fit, and take your time.`
          : `Come in, feel the fabric, try the fit, and take your time at our shop in ${store.city}.`,
        href: "/visit",
        link: "Plan a visit",
      },
      {
        key: "chosen",
        icon: Hand,
        word: "Chosen",
        title: "Picked by hand",
        text: "Every brand on our shelves is one we chose ourselves, for the fabric, the fit and a fair price.",
        href: "/brands",
        link: "See the brands",
      },
      {
        key: "family",
        icon: Users,
        word: "Family",
        title: "The whole family, one shop",
        text: "Men, women and kids, everyday wear and occasion wear, all under one roof.",
        href: "/collections",
        link: "Browse collections",
      },
      {
        key: "bag",
        icon: ShoppingBag,
        word: "Family bag",
        title: "One bag, a pocket each",
        text: "Shopping for Papa, Mummy and Beta at once? Your bag keeps each person's pieces in their own pocket and remembers their sizes.",
        href: "/products",
        link: "Start a bag",
      },
      {
        key: "packed",
        icon: Package,
        word: "Packed",
        title: "Wrapped at the counter",
        text: `Online orders are packed by us and handed to the courier in ${store.dispatchDays}.`,
      },
      {
        key: "delivered",
        icon: Truck,
        word: "Delivered",
        title: "To your door, across India",
        text: `Usually with you in ${store.deliveryDays}. Delivery is free on orders above ${formatPrice(store.freeShippingThreshold)}.`,
        href: "/shipping",
        link: "Shipping details",
      },
      {
        key: "returns",
        icon: RefreshCw,
        word: `${store.returnWindowDays}-day returns`,
        title: "Changed your mind? That's fine",
        text: `You have ${store.returnWindowDays} days from delivery to return a piece, and a wrong size can be exchanged free.`,
        href: "/returns",
        link: "Returns policy",
      },
      {
        key: "talk",
        icon: MessageCircle,
        word: "Talk to us",
        title: "A real person answers",
        text: "Unsure about a size or a fabric? Ask us, and the people at the counter will answer.",
        href: store.whatsappLink ?? "/contact",
        link: store.whatsappLink ? "WhatsApp the shop" : "Contact us",
      },
      {
        key: "visit",
        icon: MapPin,
        word: store.city,
        title: `Find us in ${store.city}`,
        text: store.confirmed.address ? store.address : `Our shop is in ${store.city}. Directions are on the visit page.`,
        href: "/directions",
        link: "Get directions",
      },
      {
        key: "brands",
        icon: Tags,
        word: "Brands",
        title: "Names you can trust",
        text: "The labels we stock are ones families already know, and new ones we've tried first.",
        href: "/brands",
        link: "Meet the brands",
      },
    ];
    return list.map((moment, index) => ({ ...moment, tone: TONES[index % TONES.length] }));
  }, [store]);

  const current = moments[active];

  return (
    <div className="min-h-screen">
      <Header />
      <main id="main">
        <ShutterHero name={store.name} city={store.city} since={store.foundedYear} />

        {/* A day at the shop: the honeycomb, and the moment in the middle told in full. */}
        <section aria-labelledby="day-heading" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="eyebrow">A day at the shop</p>
            <h2 id="day-heading" className="mt-3 font-serif text-3xl font-medium sm:text-4xl">
              How we look after you, from the counter to your door
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">Tap a bubble to bring it to the middle. Drag to wander.</p>
          </div>

          <div className="mt-10 grid items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <FloatingHoneycomb
              label="A day at the shop, as a honeycomb of moments."
              small={96}
              large={124}
              onActiveChange={setActive}
              onOpen={(index) => {
                const href = moments[index].href;
                if (href) window.location.assign(href);
              }}
              items={moments.map((moment) => ({
                key: moment.key,
                label: moment.title,
                background: moment.tone[0],
                color: moment.tone[1],
                face: (
                  <span className="pointer-events-none flex flex-col items-center gap-1.5 px-2 text-center">
                    <moment.icon className="size-6" strokeWidth={1.6} aria-hidden />
                    <span className="text-[12px] font-semibold leading-tight">{moment.word}</span>
                  </span>
                ),
              }))}
            />

            <motion.article
              key={current.key}
              aria-live="polite"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="paper-grain relative rounded-[24px] border border-border bg-card p-7 shadow-[0_24px_50px_-30px_rgb(58_31_23/0.45)] sm:p-9"
            >
              <span className="flex size-12 items-center justify-center rounded-full" style={{ background: current.tone[0], color: current.tone[1] }}>
                <current.icon className="size-6" strokeWidth={1.6} aria-hidden />
              </span>
              <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.24em] text-brass-ink">
                {String(active + 1).padStart(2, "0")} / {String(moments.length).padStart(2, "0")}
              </p>
              <h3 className="mt-2 font-serif text-2xl font-medium sm:text-3xl">{current.title}</h3>
              <p className="mt-4 text-[17px] leading-relaxed text-muted-foreground">{current.text}</p>
              {current.href && current.link && (
                <Link href={current.href} className="mt-6 inline-flex items-center gap-2 font-medium text-primary underline-offset-4 hover:underline">
                  {current.link} <ArrowRight className="size-4" aria-hidden />
                </Link>
              )}
            </motion.article>
          </div>
        </section>

        {/* Live numbers: counted from the shop's own data, never typed in. */}
        <section aria-label="The shop in numbers" className="border-y border-border bg-secondary/50">
          <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-12 sm:px-6 lg:grid-cols-4 lg:px-8">
            <Figure value={brandCount === null ? "…" : String(brandCount)} label="brands on our shelves" />
            <Figure value={inStock === null ? "…" : String(inStock)} label="pieces in stock today" />
            <Figure value={String(store.returnWindowDays)} label="days to change your mind" />
            <Figure value={formatPrice(store.freeShippingThreshold)} label="and above, delivered free" />
          </dl>
        </section>

        {store.storyNote?.trim() ? <OwnerLetter note={store.storyNote.trim()} name={store.name} since={store.foundedYear} /> : null}

        <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <BrandSeal size={56} className="mx-auto" />
          <h2 className="mt-6 font-serif text-3xl font-medium sm:text-4xl">Come and see us, or shop from home</h2>
          <p className="mt-4 text-muted-foreground">The same pieces, the same people, wherever you shop.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="gap-2 rounded-full px-8">
              <Link href="/products">
                Explore the collection <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full px-8">
              <Link href="/visit">Visit the shop</Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/**
 * The page opens on the shop's shutter. As you scroll it rolls up and the shop
 * behind it lights up. For reduced motion the shutter is simply already open.
 */
function ShutterHero({ name, city, since }: { name: string; city: string; since?: string }) {
  const stage = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: stage, offset: ["start start", "end start"] });
  const lift = useTransform(scrollYProgress, [0, 0.55], ["0%", "-104%"]);
  const glow = useTransform(scrollYProgress, [0.15, 0.6], [0.25, 1]);
  const hint = useTransform(scrollYProgress, [0, 0.12], [1, 0]);

  return (
    <div ref={stage} className={reduce ? "" : "h-[170vh]"}>
      <section aria-labelledby="story-heading" className={reduce ? "relative" : "sticky top-0 h-[100svh] overflow-hidden"}>
        <div className="boutique-wall relative flex h-full min-h-[560px] flex-col items-center px-4 pt-8 sm:pt-12">
          {/* Signboard */}
          <div className="relative z-20 flex items-center gap-3 rounded-[14px] border-2 border-[#5a3a2e] bg-[linear-gradient(180deg,#4a2a1f,#3A1F17)] px-5 py-3 text-[#F1E2C4] shadow-[0_14px_30px_-16px_rgb(58_31_23/0.8)] sm:px-7">
            <BrandSeal size={40} onDark />
            <div className="leading-none">
              <p className="font-serif text-xl sm:text-2xl">{name}</p>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[#d9b679]">{since ? `Since ${since} · ${city}` : city}</p>
            </div>
          </div>

          {/* The shop opening: what's behind the shutter */}
          <div className="relative mt-6 w-full max-w-4xl flex-1 overflow-hidden rounded-t-[28px] border-x-[10px] border-t-[10px] border-[#5a3a2e] sm:mt-8">
            <motion.div aria-hidden className="absolute inset-0" style={{ opacity: reduce ? 1 : glow, background: "radial-gradient(70% 70% at 50% 25%, #fff6e3 0%, #f3e4c8 55%, #e4cfaa 100%)" }} />
            <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 py-14 text-center">
              <p className="eyebrow">Our story</p>
              <h1 id="story-heading" className="mt-4 max-w-2xl font-serif text-4xl font-medium leading-[1.05] tracking-[-0.02em] text-primary sm:text-6xl">
                Everyday style, for the whole family
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                {name} is a family clothing shop in {city}, dressing men, women and kids in brands we have chosen ourselves.
              </p>
            </div>

            {/* The shutter itself */}
            {!reduce && (
              <motion.div aria-hidden style={{ y: lift }} className="absolute inset-0 z-20 flex flex-col">
                <div className="relative flex-1 bg-[repeating-linear-gradient(180deg,#6d5446_0_14px,#5b4337_14px_16px,#7a6152_16px_30px,#4d382d_30px_32px)] shadow-[inset_0_-18px_30px_-10px_rgb(0_0_0/0.35)]">
                  <motion.p style={{ opacity: hint }} className="absolute left-1/2 top-[38%] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#F1E2C4] px-5 py-2.5 text-[13px] font-semibold tracking-[0.06em] text-primary shadow-lg">
                    Scroll to open the shutter ↓
                  </motion.p>
                </div>
                <div className="relative h-7 bg-[#3d2a21]">
                  <span className="absolute left-1/2 top-1/2 h-2.5 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#b08d57]" />
                </div>
              </motion.div>
            )}
          </div>

        </div>
      </section>
    </div>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="text-center">
      <dt className="sr-only">{label}</dt>
      <dd className="font-serif text-4xl font-medium text-primary sm:text-5xl">{value}</dd>
      <dd className="mt-2 text-sm text-muted-foreground">{label}</dd>
    </div>
  );
}

/** The owner's own words, saved in Admin → Settings; shown only when they exist. */
function OwnerLetter({ note, name, since }: { note: string; name: string; since?: string }) {
  return (
    <section aria-label={`A letter from ${name}`} className="mx-auto max-w-3xl px-4 pt-20 sm:px-6">
      <figure className="paper-grain relative rotate-[-0.6deg] rounded-[6px] border border-[#e2d3b8] bg-[#fffaf0] px-7 py-10 shadow-[0_30px_60px_-34px_rgb(58_31_23/0.55)] sm:px-12">
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brass-ink">A note from the counter</p>
        <blockquote className="mt-5 whitespace-pre-line font-serif text-xl leading-relaxed text-primary sm:text-2xl">{note}</blockquote>
        <figcaption className="mt-8 flex items-center gap-3">
          <BrandSeal size={42} />
          <span className="font-serif text-lg italic text-primary">
            {name}
            {since ? <span className="ml-2 text-sm not-italic text-muted-foreground">since {since}</span> : null}
          </span>
        </figcaption>
      </figure>
    </section>
  );
}
