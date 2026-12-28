"use client";

/**
 * Client-side filter/sort/paginate for region pages. The static page renders
 * the default listing view (passed as `fallback`, including its JSON-LD). Only
 * when the URL has a non-default ?sort / ?tier / ?rating / ?page does this
 * component fetch the filtered rows from /api/directory/listings/.
 */
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import ListingCard from "@/components/ListingCard";
import type { CatalogListing } from "@/lib/directory/catalog";
import type { RegionContext } from "@/lib/localization/render";

type Result = {
  listings: CatalogListing[];
  total: number;
  page: number;
  totalPages: number;
};

type Props = {
  categorySlug: string;
  regionSlug: string;
  regionCtx: RegionContext;
  fallback: ReactNode;
};

function FilteredInner({ categorySlug, regionSlug, regionCtx, fallback }: Props) {
  const searchParams = useSearchParams();
  const sort = searchParams.get("sort") ?? "featured";
  const tier = searchParams.get("tier") ?? "";
  const rating = searchParams.get("rating") ?? "";
  const page = searchParams.get("page") ?? "1";
  const active =
    (sort !== "" && sort !== "featured") ||
    tier !== "" ||
    rating !== "" ||
    (page !== "" && page !== "1");

  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!active) {
      setResult(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const qs = new URLSearchParams({ category: categorySlug, region: regionSlug });
    if (sort) qs.set("sort", sort);
    if (tier) qs.set("tier", tier);
    if (rating) qs.set("rating", rating);
    if (page) qs.set("page", page);

    setLoading(true);
    fetch(`/api/directory/listings/?${qs.toString()}`, { signal: controller.signal })
      .then((res) =>
        res.ok
          ? (res.json() as Promise<Result>)
          : ({ listings: [], total: 0, page: 1, totalPages: 0 } as Result),
      )
      .then((data) => {
        setResult(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!(err instanceof DOMException && err.name === "AbortError")) setLoading(false);
      });

    return () => controller.abort();
  }, [active, categorySlug, regionSlug, sort, tier, rating, page]);

  if (!active) return <>{fallback}</>;
  if (loading && !result) return <p className="mt-4 text-zinc-500">Loading listings…</p>;
  if (!result) return <>{fallback}</>;

  if (result.listings.length === 0) {
    return (
      <p className="mt-4 text-zinc-500">
        No programs match your filters.{" "}
        <a href={`/g/${categorySlug}/${regionSlug}/`} className="underline underline-offset-2 hover:text-zinc-800">
          Clear filters
        </a>
        .
      </p>
    );
  }

  return (
    <>
      <h2 className="mt-10 text-xl font-semibold text-zinc-900">
        Listings ({result.listings.length} of {result.total})
      </h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {result.listings.map((listing) => (
          <ListingCard key={listing.id} listing={listing} regionCtx={regionCtx} />
        ))}
      </div>
    </>
  );
}

export default function RegionListingsFiltered(props: Props) {
  return (
    <Suspense fallback={props.fallback}>
      <FilteredInner {...props} />
    </Suspense>
  );
}
