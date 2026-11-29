import { renderLocalizedContent, type RegionContext } from "@/lib/localization/render";

const REGION_TOKEN_PATTERNS = [
  "in the region area",
  "from the region area",
  "around region",
  "in region",
  "near region",
  "of region",
  "from region",
  "regionurlpart",
  "region",
] as const;

function tokenPattern(token: string): RegExp {
  return new RegExp(`\\{\\{\\s*${token}\\s*\\}\\}`, "i");
}

export function hasGeoRegionToken(text: string | null | undefined): boolean {
  if (!text) return false;
  return REGION_TOKEN_PATTERNS.some((token) => tokenPattern(token).test(text));
}

export function resolveRegionHeading(
  input: string | null | undefined,
  opts: RegionContext & { fallback?: string },
): string {
  const rendered = renderLocalizedContent(
    input?.trim() || opts.fallback || opts.categoryName || "Directory",
    opts,
  );
  const regionName = opts.regionName?.trim();
  if (!regionName || rendered.toLowerCase().includes(regionName.toLowerCase())) return rendered;
  return `${rendered} in ${regionName}`;
}
