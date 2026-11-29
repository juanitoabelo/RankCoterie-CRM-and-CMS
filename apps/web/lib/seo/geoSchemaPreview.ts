import type { CatalogCategory, CatalogRegion, CategoryRegionContent } from "@/lib/directory/catalog";
import { resolveRegionFaqs } from "@/lib/directory/regionTemplate";
import { regionContext, renderLocalizedContent } from "@/lib/localization/render";
import { hasBlockOfType } from "@/lib/page-builder/tree";
import type { Block } from "@/lib/page-builder/types";
import { buildGeoAutoSchema } from "./geoAutoSchema";
import type { GeoAutoOrganization } from "./geoAutoSchema";
import {
  SITE_URL,
  geoCategoryUrl,
  geoRegionPageUrl,
  geoRegionUrl,
  parseJsonSchema,
  regionDescription,
  regionDisplayName,
} from "./geoCategorySeo";
import { resolveRegionHeading } from "./geo-tokens";

export type GeoSchemaPreviewKind = "parent" | "state" | "city" | "pagination";

export type GeoSchemaPreview = {
  kind: GeoSchemaPreviewKind;
  label: string;
  url: string;
  schema: ReturnType<typeof buildGeoAutoSchema>;
};

export function buildGeoSchemaPreviews({
  category,
  regions,
  contentRows,
  organization,
  templateBlocks = [],
}: {
  category: CatalogCategory;
  regions: CatalogRegion[];
  contentRows: CategoryRegionContent[];
  organization: GeoAutoOrganization | null;
  templateBlocks?: unknown[] | null;
}): GeoSchemaPreview[] {
  const states = regions.filter((region) => region.city === null);
  const cities = regions.filter((region) => region.city !== null);
  const state = states[0] ?? null;
  const city = cities[0] ?? null;
  const customSchema = parseJsonSchema(category.jsonSchema);
  const hasFaqBlock = hasBlockOfType(templateBlocks as Block[], "geoFaq");

  const faqRows = contentRows.filter((row) => (row.faq ?? []).length > 0);
  const explicitParentRows = faqRows.filter((row) => row.state === "ALL");
  const parentFaqSource = explicitParentRows.length ? explicitParentRows : faqRows;
  const parentFaqSeen = new Set<string>();
  const parentFaqs = parentFaqSource
    .flatMap((row) => row.faq ?? [])
    .map((faq) => ({
      q: renderLocalizedContent(faq.q, {}),
      a: renderLocalizedContent(faq.a, {}),
    }))
    .filter((faq) => {
      if (!faq.q.trim() || !faq.a.trim() || parentFaqSeen.has(faq.q)) return false;
      parentFaqSeen.add(faq.q);
      return true;
    });

  const breadcrumbsFor = (region?: CatalogRegion, pageNum?: number) => {
    const crumbs = [
      { name: "Home", url: `${SITE_URL}/` },
      { name: category.title, url: geoCategoryUrl(category.slug) },
    ];
    if (region) {
      const ctx = regionContext(regionDisplayName(region), region.slug);
      crumbs.push({
        name: ctx.regionName ?? region.slug,
        url: geoRegionUrl(category.slug, region.slug),
      });
    }
    if (region && pageNum) {
      crumbs.push({
        name: `Page ${pageNum}`,
        url: geoRegionPageUrl(category.slug, region.slug, pageNum),
      });
    }
    return crumbs;
  };

  const regionHeading = (region: CatalogRegion) => {
    const ctx = regionContext(regionDisplayName(region), region.slug);
    return resolveRegionHeading(null, {
      ...ctx,
      categoryName: category.title,
    });
  };

  const regionSchema = (region: CatalogRegion, pageNum?: number) => {
    const ctx = regionContext(regionDisplayName(region), region.slug);
    const childCities = region.city === null
      ? cities.filter((candidate) => candidate.state === region.state)
      : [];
    const itemLists = childCities.length
      ? [
          {
            name: `Cities in ${ctx.regionName ?? region.slug}`,
            description: regionDescription(category, ctx),
            items: childCities.map((candidate) => ({
              name: candidate.city ?? candidate.slug,
              url: geoRegionUrl(category.slug, candidate.slug),
            })),
          },
        ]
      : [];
    const name = pageNum
      ? `${regionHeading(region)} - Page ${pageNum}`
      : regionHeading(region);
    const url = pageNum
      ? geoRegionPageUrl(category.slug, region.slug, pageNum)
      : geoRegionUrl(category.slug, region.slug);

    return buildGeoAutoSchema({
      page: { url, name, description: regionDescription(category, ctx) },
      breadcrumbs: breadcrumbsFor(region, pageNum),
      itemLists,
      faqs: pageNum ? [] : resolveRegionFaqs(contentRows, region, ctx),
      organization,
      customSchema,
    });
  };

  const previews: GeoSchemaPreview[] = [
    {
      kind: "parent",
      label: `Parent — /g/${category.slug}/`,
      url: geoCategoryUrl(category.slug),
      schema: buildGeoAutoSchema({
        page: {
          url: geoCategoryUrl(category.slug),
          name: renderLocalizedContent(category.seoTitle || category.title, {}),
          description: renderLocalizedContent(category.metaDesc || category.description, {}),
        },
        breadcrumbs: breadcrumbsFor(),
        itemLists: states.length
          ? [
              {
                name: category.title,
                description: renderLocalizedContent(category.metaDesc || category.description, {}),
                items: states.map((candidate) => ({
                  name: candidate.stateFull,
                  url: geoRegionUrl(category.slug, candidate.slug),
                })),
              },
            ]
          : [],
        faqs: hasFaqBlock ? parentFaqs : [],
        organization,
        customSchema,
      }),
    },
  ];

  if (state) {
    previews.push({
      kind: "state",
      label: `State sample — /g/${category.slug}/${state.slug}/`,
      url: geoRegionUrl(category.slug, state.slug),
      schema: regionSchema(state),
    });
  }
  if (city) {
    previews.push({
      kind: "city",
      label: `City sample — /g/${category.slug}/${city.slug}/`,
      url: geoRegionUrl(category.slug, city.slug),
      schema: regionSchema(city),
    });
  }
  const paginationRegion = state ?? city;
  if (paginationRegion) {
    previews.push({
      kind: "pagination",
      label: `Pagination sample — /g/${category.slug}/${paginationRegion.slug}/page/2/`,
      url: geoRegionPageUrl(category.slug, paginationRegion.slug, 2),
      schema: regionSchema(paginationRegion, 2),
    });
  }

  return previews;
}
