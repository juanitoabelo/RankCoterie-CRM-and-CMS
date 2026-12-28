"use client";

/**
 * Shows the lead-form result banner after redirect (?lead=sent / ?lead=error).
 * Reads the query string on the client so the listing page can be static.
 */
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import ConversionTracker from "@/components/analytics/ConversionTracker";

function LeadBannerInner({ listingId }: { listingId: string }) {
  const searchParams = useSearchParams();
  const lead = searchParams.get("lead");
  const leadError = searchParams.get("leadError");

  if (lead === "sent") {
    return (
      <>
        <ConversionTracker eventType="lead_submit" contentId={listingId} metadata={{ source: "listing" }} />
        <div className="mx-auto mt-6 max-w-5xl rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Thanks — your message was sent. This business will get back to you shortly.
        </div>
      </>
    );
  }

  if (lead === "error") {
    return (
      <div className="mx-auto mt-6 max-w-5xl rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        {leadError || "Could not send your message. Please try again."}
      </div>
    );
  }

  return null;
}

export default function ListingLeadBanner({ listingId }: { listingId: string }) {
  return (
    <Suspense fallback={null}>
      <LeadBannerInner listingId={listingId} />
    </Suspense>
  );
}
