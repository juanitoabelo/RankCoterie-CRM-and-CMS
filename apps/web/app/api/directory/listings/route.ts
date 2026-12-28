import { NextResponse, type NextRequest } from "next/server";
import { getCatalogRepo } from "@/lib/directory/catalog";
import { getListingPage } from "@/lib/directory/listingQuery";
import type { CatalogListing } from "@/lib/directory/catalog";

export const dynamic = "force-dynamic";

/**
 * Filtered/sorted first-page listings for a region, used by
 * RegionListingsFiltered when the region page URL has ?sort / ?tier / ?rating /
 * ?page. The default (unfiltered) view is rendered on the static page itself,
 * so this route is only hit by interactive filtering.
 */
export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const categorySlug = sp.get("category") ?? "";
    const regionSlug = sp.get("region") ?? "";
    const sort = sp.get("sort") || "featured";
    const tier = sp.get("tier") || "";
    const pageParam = sp.get("page") || "1";
    const page = Math.max(1, Number.parseInt(pageParam, 10) || 1);
    if (!categorySlug || !regionSlug) {
      return NextResponse.json({ listings: [], total: 0, page: 1, totalPages: 0 }, { status: 400 });
    }

    const repo = await getCatalogRepo();
    const [cat, reg] = await Promise.all([
      repo.getCategoryBySlug(categorySlug),
      repo.getRegionBySlug(regionSlug),
    ]);
    if (!cat || !reg) {
      return NextResponse.json({ listings: [], total: 0, page: 1, totalPages: 0 }, { status: 404 });
    }

    const result = await getListingPage(
      repo,
      { categoryId: cat.id, regionId: reg.id, page },
      { exclusions: await repo.getExclusions() },
    );

    // Mirrors the filtering/sorting rules in components/RegionListings.tsx.
    let listings = result.listings as unknown as CatalogListing[];
    if (tier) listings = listings.filter((l) => l.tier === tier);
    if (sort === "newest") {
      listings = [...listings].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } else if (sort === "name") {
      listings = [...listings].sort((a, b) => a.title.localeCompare(b.title));
    }

    return NextResponse.json(
      {
        listings,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
      },
      {
        headers: {
          "Cache-Control": "public, max-age=0, must-revalidate",
          "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  } catch {
    return NextResponse.json({ listings: [], total: 0, page: 1, totalPages: 0 }, { status: 500 });
  }
}
