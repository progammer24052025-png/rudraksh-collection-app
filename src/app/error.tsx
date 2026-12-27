"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MessageCircle, RotateCw } from "lucide-react";

import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BrandSeal } from "@/components/kit/brand-mark";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store-context";

/**
 * Shown when one page fails to load. The header, footer and bag stay as they
 * are, so the shopper can try again, carry on shopping, or message the shop.
 */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const store = useStore();

  useEffect(() => {
    console.error("Page failed to load:", error);
  }, [error]);

  return (
    <div className="min-h-screen">
      <Header />
      <main id="main" className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
        <BrandSeal size={64} className="opacity-80" />
        <h1 className="mt-6 font-serif text-3xl font-medium">Sorry, this page didn&apos;t load</h1>
        <p className="mt-3 text-muted-foreground">
          Something went wrong on our side, not yours. Please try again. Your bag and wishlist are safe.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button onClick={() => reset()} className="gap-2">
            <RotateCw className="h-4 w-4" aria-hidden /> Try again
          </Button>
          <Button asChild variant="outline"><Link href="/products">Keep shopping</Link></Button>
          <Button asChild variant="ghost"><Link href="/">Home</Link></Button>
        </div>
        {store.whatsappLink && (
          <a
            href={store.whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex items-center gap-2 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            <MessageCircle className="h-4 w-4" aria-hidden /> Still stuck? Message {store.name} on WhatsApp
          </a>
        )}
      </main>
      <Footer />
    </div>
  );
}
