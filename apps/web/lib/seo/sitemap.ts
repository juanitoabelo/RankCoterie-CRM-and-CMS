import type { MetadataRoute } from "next";
import { getCatalogRepo } from "@/lib/directory/catalog";
import { filterIndexableRegions } from "@/lib/directory/indexGate";
import { filterVisibleListings, type ExclusionRule } from "@/lib/directory/visibility";
import { prisma } from "@/modules/shared";
import { TENANT_ID } from "@/lib/tenant";

export const SITE_URL = (process.env.SITE_URL ?? "https://masternet.org").replace(/\/+$/, "");

/** One labelled slice of the sitemap, used by the admin report view. */
export type SitemapGroup = {
  key: string;
  label: string;
  urls: string[];
};

export type SitemapReport = {
  siteUrl: string;
  total: number;
  groups: SitemapGroup[];
  entries: MetadataRoute.Sitemap;
};

/**
 * Build the full sitemap plus a grouped report of it in a single pass.
 *
 * Homepage, every category, and every category × region SEO page
 * (link set === index set === sitemap set), plus standalone
 * pages, published products, LIVE articles with their region variants, and
 * public custom post types and entries.
 * Region slugs are legacy DomainKeys (mixed case is canonical, e.g.
 * "San-Diego-California-CA").
 */
export async function buildSitemapReport(): Promise<SitemapReport> {
  const repo = await getCatalogRepo();
  const [
    categories,
    regions,
    products,
    articles,
    allRegions,
    pages,
    customPostTypes,
    listings,
    exclusionRows,
  ] = await Promise.all([
    repo.getCategories(),
    repo.getRegions(),
    prisma.product.findMany({
      where: { tenantId: TENANT_ID, status: "PUBLISHED", visibility: "PUBLIC" },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    }),
    prisma.contentTemplate.findMany({
      where: { tenantId: TENANT_ID, status: "LIVE", robotsIndex: true },
      select: {
        slug: true,
        updatedAt: true,
        variants: { where: { status: "LIVE" }, select: { regionId: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    }),
    prisma.region.findMany({ where: { tenantId: TENANT_ID }, select: { id: true, slug: true } }),
    prisma.page.findMany({
      where: { tenantId: TENANT_ID, status: "LIVE", robotsIndex: true, isHomepage: false },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    }),
    prisma.customPostType.findMany({
      where: { tenantId: TENANT_ID, isPublic: true },
      select: {
        id: true,
        slug: true,
        rewriteSlug: true,
        hasArchive: true,
        posts: {
          where: { tenantId: TENANT_ID, status: "PUBLISHED", robotsIndex: true },
          select: { slug: true, updatedAt: true },
          orderBy: { updatedAt: "desc" },
          take: 5000,
        },
      },
    }),
    // Candidate listings for the visibility gate: only LIVE/SUSPENDED rows can
    // pass, and the gate still applies tier, grace and exclusion rules.
    prisma.listing.findMany({
      where: {
        tenantId: TENANT_ID,
        status: { in: ["LIVE", "SUSPENDED"] },
        slug: { not: "" },
        isLandingPage: false,
      },
      select: {
        id: true,
        slug: true,
        updatedAt: true,
        domainKey: true,
        companyName: true,
        tier: true,
        status: true,
        freeGraceUntil: true,
        subscription: { select: { paymentGraceUntil: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 5000,
    }),
    prisma.excludedCompany.findMany({
      where: { tenantId: TENANT_ID, isActive: true },
      select: { domainKey: true, companyName: true },
    }),
  ]);

  // Directory listing pages. Suppressed, unpaid, suspended and expired listings
  // never reach the sitemap (same gate as the public page).
  const listingExclusions: ExclusionRule[] = exclusionRows.map((e) =>
    e.domainKey ? { domainKey: e.domainKey } : { companyNameContains: e.companyName },
  );
  const visibleListings = filterVisibleListings(
    listings.map((l) => ({
      ...l,
      paymentGraceUntil: l.subscription?.paymentGraceUntil ?? null,
    })),
    { exclusions: listingExclusions },
  );
  const listingUrls: string[] = [];
  const listingEntries: MetadataRoute.Sitemap = [];
  for (const listing of visibleListings) {
    const url = `${SITE_URL}/listing/${listing.slug}`;
    listingUrls.push(url);
    listingEntries.push({
      url,
      lastModified: listing.updatedAt,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  const entries: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...listingEntries,
  ];

  const categoryUrls: string[] = [];
  const topicUrls: string[] = [];
  const regionUrls: string[] = [];

  for (const cat of categories) {
    // Mirror generateMetadata: /g/* robots = gate AND category.robotsIndex —
    // a category turned noindex drops its parent AND all its region URLs here.
    if (!cat.robotsIndex) continue;
    const categoryUrl = `${SITE_URL}/g/${cat.slug}/`;
    categoryUrls.push(categoryUrl);
    entries.push({
      url: categoryUrl,
      changeFrequency: "weekly",
      priority: 0.8,
    });
    // /topic/* is the dedicated content view of the same Category row.
    const topicUrl = `${SITE_URL}/topic/${cat.slug}/`;
    topicUrls.push(topicUrl);
    entries.push({
      url: topicUrl,
      changeFrequency: "weekly",
      priority: 0.8,
    });
    // Every generated region is submitted (link set === index set === sitemap
    // set — see lib/directory/indexGate.ts).
    const indexableRegions = await filterIndexableRegions(repo, cat.id, regions);
    for (const region of indexableRegions) {
      const regionUrl = `${SITE_URL}/g/${cat.slug}/${region.slug}/`;
      regionUrls.push(regionUrl);
      entries.push({
        url: regionUrl,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  const productUrls: string[] = [];
  for (const product of products) {
    const url = `${SITE_URL}/${product.slug}`;
    productUrls.push(url);
    entries.push({
      url,
      lastModified: product.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  // Single posts: base URL, the token-stripped original (?region=all), and one
  // URL per published region variant — a post with N variants becomes N+1 pages.
  const articleUrls: string[] = [];
  const subtopicUrls: string[] = [];
  const articleRegionUrls: string[] = [];
  const regionSlugById = new Map(allRegions.map((r) => [r.id, r.slug]));
  for (const article of articles) {
    const baseUrl = `${SITE_URL}/${article.slug}`;
    articleUrls.push(baseUrl);
    entries.push({
      url: baseUrl,
      lastModified: article.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    });
    // /subtopic/* is the dedicated content view of the same ContentTemplate row.
    const subtopicUrl = `${SITE_URL}/subtopic/${article.slug}/`;
    subtopicUrls.push(subtopicUrl);
    entries.push({
      url: subtopicUrl,
      lastModified: article.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    });
    const allUrl = `${SITE_URL}/${article.slug}?region=all`;
    articleRegionUrls.push(allUrl);
    entries.push({
      url: allUrl,
      lastModified: article.updatedAt,
      changeFrequency: "weekly",
      priority: 0.5,
    });
    for (const variant of article.variants) {
      const regionSlug = regionSlugById.get(variant.regionId);
      if (!regionSlug) continue;
      const variantUrl = `${SITE_URL}/${article.slug}?region=${encodeURIComponent(regionSlug)}`;
      articleRegionUrls.push(variantUrl);
      entries.push({
        url: variantUrl,
        lastModified: article.updatedAt,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  }

  // Standalone pages (Page content type, served at /{slug}).
  const pageUrls: string[] = [];
  for (const page of pages) {
    if (!page.slug) continue;
    const url = `${SITE_URL}/${page.slug}`;
    pageUrls.push(url);
    entries.push({
      url,
      lastModified: page.updatedAt,
      changeFrequency: "weekly",
      priority: 0.6,
    });
  }

  const customPostArchiveUrls: string[] = [];
  const customPostUrls: string[] = [];
  for (const postType of customPostTypes) {
    if (postType.hasArchive) {
      const archiveUrl = `${SITE_URL}/${postType.rewriteSlug || postType.slug}/`;
      customPostArchiveUrls.push(archiveUrl);
      entries.push({
        url: archiveUrl,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
    for (const post of postType.posts) {
      const postUrl = `${SITE_URL}/custom-post/${postType.slug}/${post.slug}`;
      customPostUrls.push(postUrl);
      entries.push({
        url: postUrl,
        lastModified: post.updatedAt,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  const groups: SitemapGroup[] = [
    { key: "home", label: "Homepage", urls: [`${SITE_URL}/`] },
    { key: "categories", label: "Categories", urls: categoryUrls },
    { key: "topics", label: "Topics", urls: topicUrls },
    { key: "regions", label: "Category × Region", urls: regionUrls },
    { key: "products", label: "Products", urls: productUrls },
    { key: "articles", label: "Articles", urls: articleUrls },
    { key: "subtopics", label: "SubTopics", urls: subtopicUrls },
    { key: "articleRegions", label: "Article Region Variants", urls: articleRegionUrls },
    { key: "pages", label: "Standalone Pages", urls: pageUrls },
    { key: "customPostArchives", label: "Custom Post Type Archives", urls: customPostArchiveUrls },
    { key: "customPosts", label: "Custom Posts", urls: customPostUrls },
    { key: "listings", label: "Listings", urls: listingUrls },
  ];

  return { siteUrl: SITE_URL, total: entries.length, groups, entries };
}

export async function buildSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  return (await buildSitemapReport()).entries;
}
