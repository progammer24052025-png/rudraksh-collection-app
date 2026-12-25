"use client";

import { useEffect, useState } from "react";

import { parseHours, shopStatus } from "@/lib/shop-hours";
import { useStore } from "@/lib/store-context";

/** Live "Open now · till 8 PM" from the opening hours in Admin → Settings, refreshed each minute. */
export function useShopStatus() {
  const store = useStore();
  const [status, setStatus] = useState<{ open: boolean; label: string } | null>(null);
  useEffect(() => {
    // Never guess: the live status needs hours the owner has saved themselves.
    // Preview only: ?hours=Mon – Sat: 10 AM – 8 PM shows the status before hours are saved.
    const preview = process.env.NODE_ENV !== "production" ? new URLSearchParams(window.location.search).get("hours") : null;
    const hours = preview ? parseHours(preview) : store.confirmed.hours ? parseHours(store.openingHours) : null;
    if (!hours) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus(null);
      return;
    }
    const tick = () => setStatus(shopStatus(hours));
    tick();
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, [store.openingHours, store.confirmed.hours]);
  return status;
}

