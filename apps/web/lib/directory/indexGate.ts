/**
 * Rank Coterie — /g/* indexation gate: THE one rule.
 *
 * Every generated region page is indexable by default. Only pagination pages
 * without spill-over listings are excluded, because /page/2/ would otherwise
 * duplicate page 1. The same rule feeds generateMetadata robots, the sitemap,
 * the parent state index, and city pills so link and index sets stay aligned.
 *
 * Listing counts still run through the visibility gate (visibility.ts) with the
 * same candidate query the pages use, so pagination can never say "empty"
 * about a page that renders listings. Results are cached per category for 1h
 * to match `revalidate = 3600` on /g/*.
 */

import type { CatalogRegion, CategoryRegionContent, CatalogRepo } from "./catalog";
import { filterVisibleListings } from "./visibility";
import { LISTINGS_PER_PAGE } from "./listingQuery";

const CACHE_TTL_MS = 60 * 60 * 1000; // 1h — aligned with /g/* revalidate

const countsCache = new Map<string, { expires: number; value: Map<string, number> }>();

/** Test hook — drop the per-category memoization. */
export function clearIndexGateCache(): void {
  countsCache.clear();
}

/* ------------------------------------------------------------------ Pure rule */

/**
 * True when the region has content an editor actually wrote FOR this region:
 * region.custom1/custom2, or a CategoryRegionContent row matching the same
 * state/area rules resolveContent.ts uses (states match areaPart "ALL", cities
 * match their own areaPart). Shared category fallbacks do not qualify.
 */
export function hasAuthoredRegionContent(
  region: CatalogRegion,
  contents: CategoryRegionContent[],
): boolean {
  if (region.custom1?.trim() || region.custom2?.trim()) return true;
  const isState = region.city === null;
  return contents.some(
    (c) =>
      c.state === region.state &&
      (isState ? c.areaPart === "ALL" : c.areaPart === region.areaPart),
  );
}

/** The gate itself: every generated region page is indexable. */
export function isRegionIndexable(args: {
  hasAuthoredContent: boolean;
  visibleListingCount: number;
}): boolean {
  void args;
  return true;
}

/**
 * Page N (N ≥ 2) is indexable only when the region is indexable AND the region
 * has listings spilling onto that page. Also guards the /page/2/ duplicate of
 * page 1 that paginate() clamps to when totalPages === 1.
 */
export function regionPageHasListings(
  visibleListingCount: number,
  pageNum: number,
  perPage: number = LISTINGS_PER_PAGE,
): boolean {
  const page = Number.isFinite(pageNum) ? Math.max(1, Math.trunc(pageNum)) : 1;
  return visibleListingCount > (page - 1) * perPage;
}

/* ------------------------------------------------------------------ Async resolution */

/** Visible listing counts for every region of a category (cached1h). */
export async function resolveRegionListingCounts(
  repo: CatalogRepo,
  categoryId: string,
): Promise<Map<string, number>> {
  const hit = countsCache.get(categoryId);
  if (hit && hit.expires > Date.now()) return hit.value;

  const [candidates, exclusions] = await Promise.all([
    repo.getCategoryListingCandidates(categoryId),
    repo.getExclusions(),
  ]);
  const visible = new Set(
    filterVisibleListings(
      candidates.map((c) => c.listing),
      { exclusions },
    ).map((l) => l.id),
  );

  const counts = new Map<string, number>();
  for (const candidate of candidates) {
    if (!visible.has(candidate.listing.id)) continue;
    for (const regionId of candidate.regionIds) {
      counts.set(regionId, (counts.get(regionId) ?? 0) + 1);
    }
  }

  countsCache.set(categoryId, { expires: Date.now() + CACHE_TTL_MS, value: counts });
  return counts;
}

/** Gate decision for a single region page (robots noindex input). */
export async function resolveRegionIndexable(
  repo: CatalogRepo,
  categoryId: string,
  region: CatalogRegion,
): Promise<boolean> {
  void repo;
  void categoryId;
  void region;
  return true;
}

/** Gate decision for /page/N/ — region gate AND listings spill onto page N. */
export async function resolveRegionPageIndexable(
  repo: CatalogRepo,
  categoryId: string,
  region: CatalogRegion,
  pageNum: number,
): Promise<boolean> {
  const [regionIndexable, counts] = await Promise.all([
    resolveRegionIndexable(repo, categoryId, region),
    resolveRegionListingCounts(repo, categoryId),
  ]);
  if (!regionIndexable) return false;
  return regionPageHasListings(counts.get(region.id) ?? 0, pageNum);
}

/**
 * Keep every generated region in input order (priority). Used by the parent
 * state index, city pills, and the sitemap — link set and index set are the
 * same set by construction.
 */
export async function filterIndexableRegions(
  _repo: CatalogRepo,
  _categoryId: string,
  regions: CatalogRegion[],
): Promise<CatalogRegion[]> {
  return regions;
}
