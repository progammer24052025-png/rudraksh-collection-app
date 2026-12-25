"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Phone, Mail, MapPin, Clock, MessageCircle } from "lucide-react";
import { useStore } from "@/lib/store-context";
import { BrandSeal } from "@/components/kit/brand-mark";
import { InstallAppButton } from "@/components/app-updates";
import { brands as fallbackBrands } from "@/lib/config";
import { subscribeAdminRecord, subscribeBrands } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";
import { useFestival } from "@/lib/festivals";
import { Kite } from "@/components/festival-sky";
import type { Brand } from "@/lib/types";

/** Instagram glyph (the icon set no longer ships brand logos). */
function Instagram({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

const SHOP_LINKS = [
  { label: "All Products", href: "/products" },
  { label: "Collections", href: "/collections" },
  { label: "Brands", href: "/brands" },
  { label: "Wishlist", href: "/wishlist" },
  { label: "Track Order", href: "/track-order" },
];

const CARE_LINKS = [
  { label: "Contact Us", href: "/contact" },
  { label: "FAQs", href: "/faq" },
  { label: "Shipping Policy", href: "/shipping" },
  { label: "Returns & Refunds", href: "/returns" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Visit Our Store", href: "/visit" },
  { label: "Get Directions", href: "/directions" },
];

export function Footer() {
  const store = useStore();
  const uttarayan = useFestival()?.id === "uttarayan";
  // The Admin link is shown only to signed-in team members. The admin pages
  // check access themselves; hiding the link just keeps it out of shoppers' way.
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!uid) {
      setIsAdmin(false);
      return;
    }
    try {
      return subscribeAdminRecord(uid, (record) => setIsAdmin(Boolean(record)));
    } catch {
      setIsAdmin(false);
    }
  }, [uid]);
  const [brandsList, setBrandsList] = useState<Brand[]>([]);

  useEffect(() => {
    return subscribeBrands((list) => {
      const active = list.filter((b) => b.status !== "hidden");
      if (active.length > 0) setBrandsList(active);
    });
  }, []);

  const displayBrands = brandsList.length > 0 ? brandsList : fallbackBrands;

  return (
    <footer className="paper-grain relative bg-primary text-primary-foreground">
      <div aria-hidden className="brass-rule" />
      {uttarayan && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden">
          <span className="festive-kite absolute left-[6%] top-4"><Kite size={30} body="#E11D48" half="#FDE047" tail="#16A34A" /></span>
          <span className="festive-kite absolute left-[48%] top-8 hidden md:block" style={{ animationDelay: "-2s" }}><Kite size={22} body="#16A34A" half="#FDE047" tail="#2563EB" /></span>
          <span className="festive-kite absolute right-[8%] top-3" style={{ animationDelay: "-4s" }}><Kite size={34} body="#2563EB" half="#F97316" tail="#E11D48" /></span>
        </div>
      )}
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link href="/" className="inline-flex items-center gap-3" aria-label={`${store.name}, home`}>
              <BrandSeal size={44} onDark className="shrink-0" />
              <span className="font-serif text-2xl font-medium">{store.name}</span>
            </Link>
            <InstallAppButton onDark className="mt-5 flex" />
            <p className="mt-3 text-sm leading-relaxed text-primary-foreground/70">
              {store.tagline}. Everyday and ethnic wear for men, women and kids from trusted brands,
              carefully selected in {store.city} and delivered across India.
            </p>
            <div className="mt-4 flex items-start gap-2 text-sm text-primary-foreground/70">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="whitespace-pre-line">
                {store.address || store.location}
              </span>
            </div>
            {store.openingHours && (
              <div className="mt-2 flex items-start gap-2 text-sm text-primary-foreground/70">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{store.openingHours}</span>
              </div>
            )}
          </div>

          <div>
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.24em] text-brass">Shop</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {SHOP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-primary-foreground/70 transition-colors hover:text-brass">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.24em] text-brass">Brands</h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
              {displayBrands.slice(0, 8).map((brand) => (
                <li key={brand.slug}>
                  <Link
                    href={`/brands/${brand.slug}`}
                    className="text-primary-foreground/70 transition-colors hover:text-brass"
                  >
                    {brand.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.24em] text-brass">Customer Care</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {CARE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-primary-foreground/70 transition-colors hover:text-brass">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-1.5 text-sm text-primary-foreground/70">
              {store.phone && (
                <a href={`tel:${store.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 hover:text-brass">
                  <Phone className="h-4 w-4" /> {store.phone}
                </a>
              )}
              {store.whatsappLink && (
                <a href={store.whatsappLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-brass">
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </a>
              )}
              <a href={`mailto:${store.supportEmail}`} className="flex items-center gap-2 hover:text-brass">
                <Mail className="h-4 w-4" /> {store.supportEmail}
              </a>
              {store.instagramLink && (
                <a href={store.instagramLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-brass">
                  <Instagram className="h-4 w-4" /> Instagram
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-primary-foreground/15 pt-6">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm text-primary-foreground/70">
              &copy; {new Date().getFullYear()} {store.name}. All rights reserved.
            </p>
            {uttarayan && <p className="font-serif text-[15px] italic text-[#fde68a]">Kai po che! Happy Uttarayan from {store.name}.</p>}
            <div className="flex flex-wrap justify-center gap-5 text-sm">
              <Link href="/privacy" className="text-primary-foreground/70 transition-colors hover:text-brass">Privacy</Link>
              <Link href="/terms" className="text-primary-foreground/70 transition-colors hover:text-brass">Terms</Link>
              <Link href="/shipping" className="text-primary-foreground/70 transition-colors hover:text-brass">Shipping</Link>
              <Link href="/returns" className="text-primary-foreground/70 transition-colors hover:text-brass">Returns</Link>
              {isAdmin ? (
                <Link href="/admin/dashboard" className="text-primary-foreground/70 transition-colors hover:text-brass">Admin</Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
