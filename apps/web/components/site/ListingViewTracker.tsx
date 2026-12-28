"use client";

/**
 * Records one view for a listing page after it is shown in a real browser.
 * Running on the client keeps the listing page static and stops Link
 * prefetches (and crawlers, which do not run JavaScript) from adding views.
 */
import { useEffect } from "react";

export default function ListingViewTracker({ listingId }: { listingId: string }) {
  useEffect(() => {
    if (!listingId) return;
    const payload = JSON.stringify({ id: listingId });
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/listings/view/", blob);
        return;
      }
    } catch {
      // Fall back to fetch below.
    }
    fetch("/api/listings/view/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  }, [listingId]);

  return null;
}
