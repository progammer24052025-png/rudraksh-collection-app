"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { FloatingHoneycomb } from "@/components/floating-honeycomb";
import type { Brand } from "@/lib/types";

/**
 * The brand wall as a floating honeycomb of official logos. Tap a bubble to
 * bring it to the middle, tap it again to see that brand's pieces.
 */
export function BrandHoneycomb({ brands }: { brands: Brand[] }) {
  const router = useRouter();
  const [active, setActive] = useState(0);

  return (
    <div>
      <FloatingHoneycomb
        label="Brands, as a honeycomb of logos."
        onActiveChange={setActive}
        onOpen={(index) => router.push(`/brands/${brands[index].slug}`)}
        items={brands.map((brand) => ({
          key: brand.id,
          label: brand.name,
          href: `/brands/${brand.slug}`,
          face: brand.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={brand.logo} alt="" draggable={false} className="pointer-events-none h-[68%] w-[68%] object-contain" />
          ) : (
            <span className="px-3 text-center font-serif text-base">{brand.name}</span>
          ),
        }))}
      />
      <p aria-live="polite" className="mt-4 text-center text-sm text-muted-foreground">
        <span className="font-serif text-lg text-primary">{brands[active]?.name}</span>
        <span className="mx-2 text-brass">·</span>
        Tap again to see its pieces, or drag to wander
      </p>
    </div>
  );
}
