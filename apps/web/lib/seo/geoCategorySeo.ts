/**
 * GeoCategory (/g/*) SEO helpers — canonicals, metadata, JSON-LD.
 *
 * §4 of docs/geocategory-and-page-generation.md:
 *  - self-referencing canonicals on every /g/* page (admin canonicalUrl overrides
 *    the PARENT page only — region pages are unique content and always self-canonicalize)
 *  - robots index/follow honored from the GeoCategory SEO settings
 *  - BreadcrumbList + ItemList structured data (the /g tree previously emitted none)
 *  - admin-authored JSON-LD from the Schema tab, injected alongside the built-ins
 *
 * seoTitle / metaDesc may contain {{region}} tokens: they are rendered per region so
 * 665 region pages never share an identical <title> (identical titles would defeat
 * the whole point of the page multiplication).
 */

import type { Metadata } from "next";
import type { CatalogCategory, CatalogRegion } from "@/lib/directory/catalog";
import { renderLocalizedContent, regionContext, type RegionContext } from "@/lib/localization/render";
import { hasGeoRegionToken } from "./geo-tokens";

export const SITE_URL = (process.env.SITE_URL ?? "https://masternet.org").replace(/\/+$/, "");

export function geoCategoryUrl(categorySlug: string): string {
  return `${SITE_URL}/g/${categorySlug}/`;
}

export function geoRegionUrl(categorySlug: string, regionSlug: string): string {
  return `${SITE_URL}/g/${categorySlug}/${regionSlug}/`;
}

export function geoRegionPageUrl(categorySlug: string, regionSlug: string, pageNum: number): string {
  return `${SITE_URL}/g/${categorySlug}/${regionSlug}/page/${pageNum}/`;
}

export function regionDisplayName(reg: Pick<CatalogRegion, "city" | "state" | "stateFull">): string {
  return reg.city ? `${reg.city}, ${reg.state}` : reg.stateFull;
}

function regionTitle(cat: CatalogCategory, ctx: RegionContext): string {
  const configured = cat.seoTitle?.trim();
  const template = configured
    ? hasGeoRegionToken(configured)
      ? configured
      : `${configured} {{in region}}`
    : `${cat.title} {{in region}}`;
  return renderLocalizedContent(template, ctx);
}

export function regionDescription(cat: CatalogCategory, ctx: RegionContext): string {
  const configured = cat.metaDesc?.trim() || cat.description;
  const template = hasGeoRegionToken(configured)
    ? configured
    : `${configured} Focused on {{region}}.`;
  return renderLocalizedContent(template, ctx);
}

function localizedKeywords(cat: CatalogCategory, ctx?: RegionContext): string[] | undefined {
  if (cat.metaKeywords.length === 0) return undefined;
  const renderCtx: RegionContext = { ...(ctx ?? {}), categoryName: ctx?.categoryName ?? cat.title };
  const rendered = cat.metaKeywords.map((keyword) => renderLocalizedContent(keyword, renderCtx));
  const regionName = ctx?.regionName?.trim();
  if (!regionName) return rendered;
  const alreadyLocalized =
    cat.metaKeywords.some((keyword) => hasGeoRegionToken(keyword)) ||
    rendered.some((keyword) => keyword.toLowerCase().includes(regionName.toLowerCase()));
  return alreadyLocalized ? rendered : [...rendered, regionName];
}

function baseMetadata(
  cat: CatalogCategory,
  title: string,
  description: string,
  indexable = true,
  keywords?: string[],
): Metadata {
  return {
    title,
    description,
    keywords: keywords?.length ? keywords : undefined,
    // Index gate (lib/directory/indexGate.ts) can only force index OFF — the
    // admin's robotsIndex/robotsFollow still apply on top.
    robots: { index: indexable && cat.robotsIndex, follow: cat.robotsFollow },
    ...(cat.ogImage
      ? { openGraph: { title, description, images: [{ url: cat.ogImage }] } }
      : {}),
  };
}

/** Parent page /g/{category}/ — tokens stripped, admin canonicalUrl honored. */
export function parentGeoMetadata(cat: CatalogCategory): Metadata {
  const title = renderLocalizedContent(cat.seoTitle || cat.title, {});
  const description = renderLocalizedContent(cat.metaDesc || cat.description, {});
  return {
    ...baseMetadata(cat, title, description, true, localizedKeywords(cat)),
    alternates: { canonical: cat.canonicalUrl || geoCategoryUrl(cat.slug) },
  };
}

/** Region page /g/{category}/{region}/ — tokens rendered, ALWAYS self-canonical. */
export function regionGeoMetadata(
  cat: CatalogCategory,
  reg: CatalogRegion,
  opts: { indexable?: boolean } = {},
): Metadata {
  const ctx = regionContext(regionDisplayName(reg), reg.slug);
  const title = regionTitle(cat, ctx);
  const description = regionDescription(cat, ctx);
  return {
    ...baseMetadata(cat, title, description, opts.indexable ?? true, localizedKeywords(cat, ctx)),
    alternates: { canonical: geoRegionUrl(cat.slug, reg.slug) },
  };
}

/** Pagination page /g/{category}/{region}/page/{n}/ — self-canonical. */
export function regionPageGeoMetadata(
  cat: CatalogCategory,
  reg: CatalogRegion,
  pageNum: number,
  opts: { indexable?: boolean } = {},
): Metadata {
  const ctx = regionContext(regionDisplayName(reg), reg.slug);
  const base = regionTitle(cat, ctx);
  const title = `${base} - Page ${pageNum}`;
  const description = regionDescription(cat, ctx);
  return {
    ...baseMetadata(cat, title, description, opts.indexable ?? true, localizedKeywords(cat, ctx)),
    alternates: { canonical: geoRegionPageUrl(cat.slug, reg.slug, pageNum) },
  };
}

/** BreadcrumbList JSON-LD: Home › … › current page. */
export function breadcrumbJsonLd(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

/** ItemList JSON-LD for a list of linked entries (e.g. the parent state index). */
export function itemListJsonLd(name: string, description: string, items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    description,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

/**
 * FAQPage JSON-LD from a region's authored FAQ blocks. Only emitted when the
 * page actually renders the same questions (structured data mirrors content).
 */
export function faqJsonLd(faqs: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

/**
 * Parse admin-authored JSON-LD from the Schema tab. Returns null on empty/invalid
 * input so a bad paste can never break page rendering (the admin form validates too).
 */
export function parseJsonSchema(raw: string | null | undefined): object | null {
  if (!raw?.trim()) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed !== null && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

/** Serialize JSON-LD for a <script type="application/ld+json"> tag (safe against `</script>`). */
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
