/**
 * Region-page template view — resolves the GeoCategory single-page template
 * for a state/city page and assembles every live value the renderer needs
 * (region bindings, state index, region FAQ, region listings).
 *
 * Used by /g/[category]/[region]/ and its /page/N/ variant so both render
 * exactly like the template built in the admin builder. Returns null when no
 * template (or an empty block tree) exists — callers fall back to their
 * legacy layout.
 */

import type { Block } from "@/lib/page-builder/types";
import type {
  CatalogCategory,
  CatalogCategoryImage,
  CatalogRegion,
  CatalogRepo,
  CategoryRegionContent,
} from "./catalog";
import { filterIndexableRegions } from "./indexGate";
import { getListingPage } from "./listingQuery";
import { renderLocalizedContent, type RegionContext } from "@/lib/localization/render";
import { sanitizeRegionContent } from "@/lib/region-content-sanitizer.server";
import { geoRegionUrl } from "@/lib/seo/geoCategorySeo";
import {
  parseGeoCategoryTemplateData,
  resolveGeoCategoryTemplate,
} from "@/modules/geo-category-template";
import type { ContainerSettings } from "@/lib/geo-category-template/types";
import type { GeoBindingData } from "@/lib/geo-category-template/geo-bindings";
import type {
  GeoFaqItem,
  GeoStateLink,
  GeoTemplateListing,
  GeoTopicLink,
} from "@/components/admin/geo-category-template-builder/GeoCategoryTemplateRenderer";

export type RegionFaqItem = GeoFaqItem;

/**
 * FAQ match rule shared by both region routes — same (state, areaPart)
 * resolution as resolveContent, token-rendered per region. The FAQPage
 * JSON-LD on the base region page mirrors exactly this list.
 */
function hasFaqItems(faq: CategoryRegionContent["faq"] | undefined): faq is Array<{ q: string; a: string }> {
  return Array.isArray(faq) && faq.some((item) => item?.q?.trim() && item?.a?.trim());
}

function renderFaqItems(
  faq: Array<{ q: string; a: string }> | undefined,
  ctx: RegionContext,
): RegionFaqItem[] {
  return (faq ?? [])
    .map((f) => ({
      q: renderLocalizedContent(f.q, ctx),
      a: sanitizeRegionContent(renderLocalizedContent(f.a, ctx)),
    }))
    .filter((f) => f.q.trim() && f.a.trim());
}

export function resolveRegionFaqs(
  contents: CategoryRegionContent[],
  reg: Pick<CatalogRegion, "id" | "city" | "state" | "areaPart">,
  ctx: RegionContext,
  canonicalFaq: Array<{ q: string; a: string }> = [],
): RegionFaqItem[] {
  const stateContents = contents.filter((c) => c.state === reg.state);
  const exact = stateContents.find((c) => c.regionId === reg.id);
  const stateAll = stateContents.find((c) => c.areaPart === "ALL");
  const areaRow = reg.city === null ? undefined : stateContents.find((c) => c.areaPart === reg.areaPart);

  const chosen = reg.city === null
    ? [exact, stateAll, { faq: canonicalFaq }].find((row) => hasFaqItems(row?.faq))
    : [exact, areaRow, stateAll, { faq: canonicalFaq }].find((row) => hasFaqItems(row?.faq));

  return renderFaqItems(chosen?.faq, ctx);
}

export function resolveCanonicalGeoFaqs(
  contents: CategoryRegionContent[],
  canonicalFaq: Array<{ q: string; a: string }> = [],
  ctx: RegionContext = {},
): RegionFaqItem[] {
  if (hasFaqItems(canonicalFaq)) return renderFaqItems(canonicalFaq, ctx);
  const explicitAll = contents.filter((row) => row.state === "ALL" && hasFaqItems(row.faq));
  const source = explicitAll.length > 0 ? explicitAll : contents.filter((row) => hasFaqItems(row.faq));
  const seen = new Set<string>();
  return source
    .flatMap((row) => renderFaqItems(row.faq, ctx))
    .filter((item) => {
      if (seen.has(item.q)) return false;
      seen.add(item.q);
      return true;
    });
}

export interface RegionTemplateView {
  blocks: Block[];
  containerSettings: ContainerSettings;
  geo: GeoBindingData;
  states: GeoStateLink[];
  topics: GeoTopicLink[];
  faq: GeoFaqItem[];
  listings: GeoTemplateListing[];
}

export async function resolveRegionTemplateView({
  repo,
  cat,
  reg,
  ctx,
  introHtml,
  descHtml,
  alternativeIntroHtml,
  stateAlternativeIntroHtml,
  cityAlternativeIntroHtml,
  regionBox1Html,
  regionBox2Html,
  faqs,
  heroImage,
}: {
  repo: CatalogRepo;
  cat: CatalogCategory;
  reg: CatalogRegion;
  ctx: RegionContext;
  /** Region-resolved parent intro (tokens rendered for this region). */
  introHtml: string;
  /** Region-resolved description — merged into the hero's description. */
  descHtml: string;
  /** Alternative intro kept separate from the Region custom content boxes. */
  alternativeIntroHtml: string;
  stateAlternativeIntroHtml: string;
  cityAlternativeIntroHtml: string;
  regionBox1Html: string;
  regionBox2Html: string;
  faqs: RegionFaqItem[];
  /** STATE/CITY position image for this region (hero fallback + bindings). */
  heroImage: CatalogCategoryImage | null;
}): Promise<RegionTemplateView | null> {
  const template = await resolveGeoCategoryTemplate(cat.id);
  if (!template) return null;
  const { blocks, containerSettings } = parseGeoCategoryTemplateData(template.data);
  if (blocks.length === 0) return null;

  const exclusions = await repo.getExclusions();
  const [allRegions, listingPage] = await Promise.all([
    repo.getRegions(),
    getListingPage(repo, { categoryId: cat.id, regionId: reg.id }, { exclusions }),
  ]);

  // Same state index as the parent page — feeds geoRegionNav and the sidebar's
  // "Programs by state" widget on region pages. City children are grouped by
  // exact state code so the accordions match the state-page city chips.
  const [states, cities, allCategories] = await Promise.all([
    filterIndexableRegions(
      repo,
      cat.id,
      allRegions.filter((r) => r.city === null),
    ),
    filterIndexableRegions(
      repo,
      cat.id,
      allRegions.filter((r) => r.city !== null),
    ),
    repo.getCategories(),
  ]);
  const citiesByState = new Map<string, typeof cities>();
  for (const city of cities) {
    const siblings = citiesByState.get(city.state) ?? [];
    siblings.push(city);
    citiesByState.set(city.state, siblings);
  }
  const stateLinks: GeoStateLink[] = states.map((s) => ({
    slug: s.slug,
    state: s.state,
    stateFull: s.stateFull,
    url: `/g/${cat.slug}/${s.slug}/`,
    cities: (citiesByState.get(s.state) ?? []).map((city) => ({
      slug: city.slug,
      name: city.city ?? city.stateFull,
      url: `/g/${cat.slug}/${city.slug}/`,
    })),
  }));

  const listingCtx: RegionContext = { ...ctx, contentTokens: undefined };
  const listings: GeoTemplateListing[] = listingPage.visible.map((l) => ({
    id: l.id,
    title: l.title,
    slug: l.slug,
    href: `/listing/${l.slug}/`,
    summary: renderLocalizedContent(l.summary, listingCtx),
    city: l.city,
    state: l.state,
    image: l.avatarImage ? `/api/assets/${l.avatarImage}/` : null,
    tier: l.tier,
  }));

  const heroUrl = heroImage ? `/api/assets/${heroImage.imageAssetId}/` : null;
  const geo: GeoBindingData = {
    category: {
      title: cat.title,
      slug: cat.slug,
      // Hero description carries the region's resolved intro + description
      // (the legacy region layout showed both right under the breadcrumb).
      description: [introHtml, descHtml].filter(Boolean).join(""),
      resolvedIntro: introHtml,
      resolvedDescription: descHtml,
      parentContent: sanitizeRegionContent(renderLocalizedContent(cat.description, ctx)),
      alternativeIntro: alternativeIntroHtml,
      stateAlternativeIntro: stateAlternativeIntroHtml,
      cityAlternativeIntro: cityAlternativeIntroHtml,
      stateContent: sanitizeRegionContent(renderLocalizedContent(cat.stateDesc, ctx)),
      cityContent: sanitizeRegionContent(renderLocalizedContent(cat.cityDesc, ctx)),
      stateInit: sanitizeRegionContent(renderLocalizedContent(cat.stateInit, ctx)),
      cityInit: sanitizeRegionContent(renderLocalizedContent(cat.cityInit, ctx)),
      metaDesc: cat.metaDesc,
      seoTitle: cat.seoTitle,
      focusKeyphrase: cat.focusKeyphrase,
      author: cat.author ?? null,
      authorUrl: cat.authorUrl ?? null,
    },
    pageKind: reg.city === null ? "state" : "city",
    region: {
      slug: reg.slug,
      state: reg.state,
      stateFull: reg.stateFull,
      city: reg.city,
      displayName: reg.city ? `${reg.city}, ${reg.state}` : reg.stateFull,
      url: geoRegionUrl(cat.slug, reg.slug),
      contentBox1: regionBox1Html,
      contentBox2: regionBox2Html,
    },
    categoryUrl: geoRegionUrl(cat.slug, reg.slug),
    heroImage: heroUrl,
    heroImageAlt: heroImage?.alt || heroImage?.title || null,
    heroImageCaption: heroImage?.caption || null,
    stateImage: heroUrl && reg.city === null ? heroUrl : null,
    cityImage: heroUrl && reg.city !== null ? heroUrl : null,
    statesCount: states.length,
    listingsCount: listingPage.total,
  };

  const topics: GeoTopicLink[] = allCategories
    .filter((c) => c.id !== cat.id)
    .slice(0, 8)
    .map((c) => ({ slug: c.slug, title: c.title, url: `/g/${c.slug}/` }));

  return {
    blocks: blocks as unknown as Block[],
    containerSettings,
    geo,
    states: stateLinks,
    topics,
    faq: faqs,
    listings,
  };
}
