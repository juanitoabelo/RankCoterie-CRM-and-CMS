/**
 * Rank Coterie — resolve localized category content for a given page (legacy §6.5e rules).
 *
 * Priority per page type, faithful to the legacy GeoCategory resolution:
 *   State page:  categoryRegionContent(state,ALL) → region.custom1/custom2 → category.stateInit
 *                → category.description   (description = category.stateDesc when present)
 *   City page:   categoryRegionContent(state,areaPart) → city fallback chain
 *                → category.cityInit → category.description (description = category.cityDesc)
 * Returns raw text still containing tokens; call `renderLocalizedContent` afterwards.
 */

import type {
  CatalogCategory,
  CatalogRegion,
  CategoryRegionContent,
} from "./catalog";

export interface ResolvedCategoryContent {
  intro: string;
  description: string;
}

/**
 * Resolve only the page-specific alternative intro. Keep region custom1/custom2
 * out of this chain so templates can render those boxes in their own positions.
 */
export function resolveAlternativeIntro(
  category: Pick<CatalogCategory, "description" | "stateInit" | "cityInit">,
  region: CatalogRegion | null,
  contents: CategoryRegionContent[],
): string {
  if (!region) return category.description ?? "";
  return region.city
    ? resolveCityAlternativeIntro(category, region, contents)
    : resolveStateAlternativeIntro(category, region, contents);
}

export function resolveStateAlternativeIntro(
  category: Pick<CatalogCategory, "stateInit">,
  region: Pick<CatalogRegion, "state"> | null,
  contents: CategoryRegionContent[],
): string {
  if (!region) return category.stateInit ?? "";
  const stateContents = contents.filter((content) => content.state === region.state);
  const nonEmptyText = (content: CategoryRegionContent | undefined) =>
    content?.text?.trim() ? content.text : undefined;
  return nonEmptyText(stateContents.find((content) => content.areaPart === "ALL")) ??
    category.stateInit ??
    "";
}

export function resolveCityAlternativeIntro(
  category: Pick<CatalogCategory, "cityInit">,
  region: Pick<CatalogRegion, "id" | "state" | "city" | "areaPart"> | null,
  contents: CategoryRegionContent[],
): string {
  if (!region) return category.cityInit ?? "";
  const stateContents = contents.filter((content) => content.state === region.state);
  const nonEmptyText = (content: CategoryRegionContent | undefined) =>
    content?.text?.trim() ? content.text : undefined;
  const alternative = region.city
    ? nonEmptyText(stateContents.find((content) => content.regionId === region.id)) ??
      nonEmptyText(stateContents.find((content) => content.areaPart === region.areaPart)) ??
      nonEmptyText(stateContents.find((content) => content.areaPart === "ALL"))
    : undefined;

  return alternative ?? category.cityInit ?? "";
}

export function resolveCategoryContent(
  category: Pick<
    CatalogCategory,
    "description" | "stateInit" | "stateDesc" | "cityInit" | "cityDesc"
  >,
  region: CatalogRegion | null,
  contents: CategoryRegionContent[],
): ResolvedCategoryContent {
  // No region ("ALL" / parent page): strip tokens via empty regionContext + category defaults.
  if (!region) {
    return {
      intro: category.description ?? "",
      description: "",
    };
  }

  const isState = region.city === null;
  const stateContents = contents.filter((c) => c.state === region.state);
  const exactText = stateContents.find((c) => c.regionId === region.id)?.text;

  if (isState) {
    const matched =
      exactText ??
      stateContents.find((c) => c.areaPart === "ALL")?.text ??
      region.custom1 ??
      region.custom2 ??
      category.stateInit ??
      category.description ??
      "";
    return {
      intro: matched,
      description: category.stateDesc ?? "",
    };
  }

  // City page: match exact city override, then state-area, then fall back to city content.
  const matched =
    exactText ??
    stateContents.find((c) => c.areaPart === region.areaPart)?.text ??
    region.custom1 ??
    region.custom2 ??
    category.cityInit ??
    category.description ??
    "";
  return {
    intro: matched,
    description: category.cityDesc ?? "",
  };
}