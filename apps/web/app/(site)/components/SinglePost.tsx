import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { prisma, TENANT_ID } from "@/modules/shared";
import { renderLocalizedContent } from "@/lib/localization/render";
import type { RegionContext } from "@/lib/localization/render";
import {
  buildRegionChoices,
  regionLabel,
  resolvePostRegion,
} from "@/lib/localization/postRegion";
import { resolveBlogTemplate, parseBlogTemplateData } from "@/modules/blog-template";
import BlogTemplateRenderer from "@/components/admin/blog-template-builder/BlogTemplateRenderer";
import type { BlogTemplateBlock, ContainerSettings } from "@/lib/blog-template/types";

/**
 * Single post (article) rendering served from the root `/[slug]` route.
 * Lookup order inside the route is product → page → single post.
 *
 * Region priority (see lib/localization/postRegion.ts): explicit ?region= →
 * "all" (token-stripped original) → geo state → first published variant.
 */

/** US state code from Vercel's geo headers; null in local dev / non-US. */
async function getGeoState(): Promise<string | null> {
  try {
    const h = await headers();
    if ((h.get("x-vercel-ip-country") ?? "").toUpperCase() !== "US") return null;
    return h.get("x-vercel-ip-country-region");
  } catch {
    return null;
  }
}

export async function getSinglePostSeo(
  slug: string,
  region?: string,
): Promise<Metadata | null> {
  const article = await prisma.contentTemplate.findFirst({
    where: { tenantId: TENANT_ID, slug, status: "LIVE" },
    select: {
      title: true,
      metaDesc: true,
      metaKeywords: true,
      seoTitle: true,
      ogImage: true,
      canonicalUrl: true,
      robotsIndex: true,
      robotsFollow: true,
      category: { select: { title: true } },
      categories: { select: { category: { select: { title: true } } } },
      variants: {
        where: { status: "LIVE" },
        select: { regionId: true },
      },
    },
  });
  if (!article) return null;

  const [allRegions, geoState] = await Promise.all([
    prisma.region.findMany({ orderBy: [{ priority: "asc" }, { id: "asc" }] }),
    getGeoState(),
  ]);
  const resolved = resolvePostRegion({
    param: region,
    regions: allRegions,
    variantRegionIds: article.variants.map((v) => v.regionId),
    geoState,
  });
  const ctx: RegionContext =
    resolved.kind === "region"
      ? {
          regionName: regionLabel(resolved.region),
          regionUrlPart: resolved.region.slug,
          categoryName: article.category?.title,
        }
      : { categoryName: article.category?.title };

  const title = renderLocalizedContent(article.seoTitle || article.title, ctx);
  const description = article.metaDesc
    ? renderLocalizedContent(article.metaDesc, ctx)
    : undefined;

  const metaKeywords = article.metaKeywords
    ? (JSON.parse(article.metaKeywords) as string[])
    : [];

  return {
    title: article.metaDesc ? `${title} | Rank Coterie` : title,
    description,
    keywords: metaKeywords.length > 0 ? metaKeywords : undefined,
    robots: {
      index: article.robotsIndex,
      follow: article.robotsFollow,
    },
    alternates: article.canonicalUrl ? { canonical: article.canonicalUrl } : undefined,
    openGraph: article.ogImage
      ? {
          title,
          description,
          images: [{ url: article.ogImage }],
        }
      : undefined,
  };
}

export async function loadSinglePost(slug: string, region?: string) {
  const article = await prisma.contentTemplate.findFirst({
    where: { tenantId: TENANT_ID, slug, status: "LIVE" },
    include: {
      category: { select: { slug: true, title: true } },
      categories: { select: { category: { select: { slug: true, title: true } } } },
      tagLinks: { select: { tag: { select: { name: true } } } },
      authorUser: { select: { firstName: true, lastName: true, email: true } },
      featuredImage: { select: { id: true, alt: true, caption: true } },
      variants: {
        where: { status: "LIVE" },
        select: { regionId: true, body: true },
      },
    },
  });
  if (!article) return null;

  const [allRegions, geoState, previousArticles, nextArticles, recentPosts] = await Promise.all([
    prisma.region.findMany({ orderBy: [{ priority: "asc" }, { id: "asc" }] }),
    getGeoState(),
    prisma.contentTemplate.findMany({
      where: { tenantId: TENANT_ID, status: "LIVE", slug: { not: "" } },
      orderBy: [
        { publishedAt: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
        { id: "desc" },
      ],
      cursor: { id: article.id },
      skip: 1,
      take: 1,
      select: { title: true, slug: true, publishedAt: true, createdAt: true },
    }),
    prisma.contentTemplate.findMany({
      where: { tenantId: TENANT_ID, status: "LIVE", slug: { not: "" } },
      orderBy: [
        { publishedAt: { sort: "asc", nulls: "first" } },
        { createdAt: "asc" },
        { id: "asc" },
      ],
      cursor: { id: article.id },
      skip: 1,
      take: 1,
      select: { title: true, slug: true, publishedAt: true, createdAt: true },
    }),
    prisma.contentTemplate.findMany({
      where: {
        tenantId: TENANT_ID,
        status: "LIVE",
        slug: { not: "" },
        id: { not: article.id },
      },
      orderBy: [
        { publishedAt: { sort: "desc", nulls: "last" } },
        { createdAt: "desc" },
        { id: "desc" },
      ],
      take: 5,
      select: { title: true, slug: true, publishedAt: true, createdAt: true },
    }),
  ]);
  const variantRegionIds = article.variants.map((v) => v.regionId);
  const resolved = resolvePostRegion({
    param: region,
    regions: allRegions,
    variantRegionIds,
    geoState,
  });

  let body: string;
  let regionDisplayName: string | null = null;

  if (resolved.kind === "general") {
    body = renderLocalizedContent(article.body, {
      categoryName: article.category?.title,
    });
  } else {
    const active = resolved.region;
    regionDisplayName = regionLabel(active);

    const variant = article.variants.find((v) => v.regionId === active.id);
    if (variant) {
      body = variant.body;
    } else {
      const ctx: RegionContext = {
        regionName: regionDisplayName,
        regionUrlPart: active.slug,
        categoryName: article.category?.title,
      };
      body = renderLocalizedContent(article.body, ctx);
    }
  }

  const regionChoices = buildRegionChoices(allRegions, variantRegionIds, resolved);

  // Try to resolve blog single template
  let blocks: BlogTemplateBlock[] = [];
  let containerSettings: ContainerSettings | undefined;

  try {
    const template = await resolveBlogTemplate("single", {
      pageId: article.id,
      pageType: "article",
      pathname: `/${slug}`,
    });
    if (template) {
      const parsed = parseBlogTemplateData(template.data);
      blocks = parsed.blocks;
      containerSettings = parsed.containerSettings;
    }
  } catch {
    // Blog template model may not exist yet
  }

  return {
    article,
    body,
    regionDisplayName,
    regionChoices,
    blocks,
    containerSettings,
    previousArticle: previousArticles[0] ?? null,
    nextArticle: nextArticles[0] ?? null,
    recentPosts,
  };
}

type SinglePostData = NonNullable<Awaited<ReturnType<typeof loadSinglePost>>>;

export function SinglePost({
  article,
  body,
  regionChoices,
  blocks,
  containerSettings,
  previousArticle,
  nextArticle,
  recentPosts,
}: SinglePostData) {
  // If a template is assigned, use the template renderer
  if (blocks.length > 0) {
    return (
      <article className="pt-[50px] pb-[50px]">
        <BlogTemplateRenderer
          blocks={blocks}
          containerSettings={containerSettings}
          article={{
            ...article,
            body,
            featuredImage: article.featuredImage
              ? `/api/assets/${article.featuredImage.id}/`
              : null,
            featuredImageAlt: article.featuredImage?.alt ?? null,
            featuredImageCaption: article.featuredImage?.caption ?? null,
          }}
          previousArticle={previousArticle}
          nextArticle={nextArticle}
          recentPosts={recentPosts}
          templateType="single"
        />
      </article>
    );
  }

  // Fallback: default article layout
  return (
    <article className="pt-[50px] pb-[50px]">
      <div className="mx-auto max-w-[1200px]">
        {regionChoices.length > 1 && (
          <nav aria-label="Region versions" className="mb-6 flex flex-wrap gap-2">
            {regionChoices.map((choice) =>
              choice.active ? (
                <span
                  key={choice.slug}
                  aria-current="true"
                  className="rounded-full bg-zinc-900 px-3 py-1 text-xs font-medium text-white"
                >
                  {choice.label}
                </span>
              ) : (
                <Link
                  key={choice.slug}
                  href={`/${article.slug}?region=${encodeURIComponent(choice.slug)}`}
                  className="rounded-full border border-zinc-300 px-3 py-1 text-xs font-medium text-zinc-600 hover:border-zinc-400 hover:text-zinc-900"
                >
                  {choice.label}
                </Link>
              ),
            )}
          </nav>
        )}

        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          {article.title}
        </h1>

        {(() => {
          const allCategories =
            article.categories.length > 0
              ? article.categories.map((c) => c.category)
              : article.category
                ? [article.category]
                : [];
          const authorName = article.authorUser
            ? `${article.authorUser.firstName ?? ""} ${article.authorUser.lastName ?? ""}`.trim() ||
              article.authorUser.email
            : article.author;
          return (
            <>
              {(allCategories.length > 0 || authorName) && (
                <p className="mt-2 text-sm text-zinc-500">
                  {authorName && <span>By {authorName}</span>}
                  {authorName && allCategories.length > 0 && <span> · </span>}
                  {allCategories.length > 0 && (
                    <span>
                      in{" "}
                      {allCategories.map((c, index) => (
                        <span key={c.slug}>
                          {index > 0 && ", "}
                          <a
                            href={`/topic/${c.slug}/`}
                            className="underline underline-offset-2 hover:text-zinc-700"
                          >
                            {c.title}
                          </a>
                        </span>
                      ))}
                    </span>
                  )}
                </p>
              )}
              {article.tagLinks.length > 0 && (
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                  <span>Tags:</span>
                  {article.tagLinks.map((link) => (
                    <span
                      key={link.tag.name}
                      className="rounded-full bg-zinc-100 px-2 py-0.5 text-zinc-600"
                    >
                      {link.tag.name}
                    </span>
                  ))}
                </p>
              )}
            </>
          );
        })()}

        <div
          className="prose prose-zinc mt-8 max-w-none"
          dangerouslySetInnerHTML={{ __html: body ?? "" }}
        />

        {article.jsonSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: article.jsonSchema }}
          />
        )}
      </div>
    </article>
  );
}
