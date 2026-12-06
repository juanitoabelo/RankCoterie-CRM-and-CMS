import type { CatalogCategoryImage, CatalogRegionWidget } from "./catalog";

export interface GeoFeaturedImages {
  primary: CatalogCategoryImage | null;
  state: CatalogCategoryImage | null;
  city: CatalogCategoryImage | null;
}

export const RESERVED_REGION_WIDGET_TOKENS = new Set([
  "region",
  "in region",
  "around region",
  "near region",
  "of region",
  "from region",
  "in the region area",
  "from the region area",
  "regionurlpart",
  "region2inject",
  "catname",
  "in catname",
  "subcat",
  "subcattext",
  "maingeocontentfeturedimage",
  "stategeocontentfeturedimage",
  "citygeocontentfeturedimage",
]);

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/'/g, "&#39;");
}

function featuredImageMarkup(image: CatalogCategoryImage | null): string {
  if (!image) return "";

  const alt = image.alt ?? image.title ?? "";
  const title = image.title ? ` title="${escapeHtmlAttribute(image.title)}"` : "";
  return `<img src="/api/assets/${encodeURIComponent(image.imageAssetId)}/" alt="${escapeHtmlAttribute(alt)}"${title} loading="lazy" class="geo-content-featured-image" />`;
}

export function buildGeoContentTokens(
  widgets: CatalogRegionWidget[] = [],
  images: GeoFeaturedImages = { primary: null, state: null, city: null },
): Record<string, string> {
  const tokens: Record<string, string> = {
    maingeocontentfeturedimage: featuredImageMarkup(images.primary),
    stategeocontentfeturedimage: featuredImageMarkup(images.state),
    citygeocontentfeturedimage: featuredImageMarkup(images.city),
  };

  for (const widget of widgets) {
    const tokenName = widget.tokenName.trim().toLowerCase();
    if (tokenName) tokens[tokenName] = widget.content;
  }

  return tokens;
}