import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { Block } from "@/lib/page-builder/types";
import { getCatalogRepo } from "@/lib/directory/catalog";
import { filterIndexableRegions } from "@/lib/directory/indexGate";
import { getListingPage } from "@/lib/directory/listingQuery";
import { renderLocalizedContent } from "@/lib/localization/render";
import {
  resolveGeoCategoryTemplate,
  resolveGeoCategoryContainerStyle,
  parseGeoCategoryTemplateData,
} from "@/modules/geo-category-template";
import { resolveCanonicalGeoFaqs } from "@/lib/directory/regionTemplate";
import GeoCategoryTemplateRenderer from "@/components/admin/geo-category-template-builder/GeoCategoryTemplateRenderer";
import type { GeoBindingData } from "@/lib/geo-category-template/geo-bindings";
import {
  SITE_URL,
  geoCategoryUrl,
  geoRegionUrl,
  parentGeoMetadata,
  parseJsonSchema,
} from "@/lib/seo/geoCategorySeo";
import { geoAutoJsonLdHtml } from "@/lib/seo/geoAutoPageSchema";
import { buildGeoInternalLinks, injectInternalLinks } from "@/lib/seo/internalLinks";
import { buildGeoContentTokens } from "@/lib/directory/contentTokens";
import { sanitizeRegionContent } from "@/lib/region-content-sanitizer.server";

/** True when the template tree contains a block of the given type at any depth. */
function hasBlockOfType(value: unknown, type: string): boolean {
  if (!value || typeof value !== "object") return false;
  if (Array.isArray(value)) return value.some((v) => hasBlockOfType(v, type));
  const obj = value as Record<string, unknown>;
  return obj.type === type || Object.values(obj).some((v) => hasBlockOfType(v, type));
}

export const revalidate = 3600;

interface Props {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams() {
  const repo = await getCatalogRepo();
  const categories = await repo.getCategories();
  return categories.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const repo = await getCatalogRepo();
  const cat = await repo.getCategoryBySlug(category);
  if (!cat) return {};
  return parentGeoMetadata(cat);
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const repo = await getCatalogRepo();
  const cat = await repo.getCategoryBySlug(category);
  if (!cat) notFound();

  // Parent position image (CategoryImage PRIMARY — uploaded in the GeoCategory
  // edit page; alt/title/caption come from the Media Library edit drawer).
  // Region Widgets are global, so their tokens resolve on the parent
  // GeoCategory page as well as on region pages.
  const [heroImage, globalWidgets] = await Promise.all([
    repo.getCategoryImage(cat.id, "PRIMARY"),
    repo.getGlobalRegionWidgets ? repo.getGlobalRegionWidgets() : Promise.resolve([]),
  ]);
  const contentTokens = buildGeoContentTokens(globalWidgets, { primary: heroImage, state: null, city: null });
  const ctx = { contentTokens };

  const allRegions = await repo.getRegions();
  const [states, cities] = await Promise.all([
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
  ]);
  const citiesByState = new Map<string, typeof cities>();
  for (const city of cities) {
    const siblings = citiesByState.get(city.state) ?? [];
    siblings.push(city);
    citiesByState.set(city.state, siblings);
  }
  const internalLinks = buildGeoInternalLinks({
    categoryTitle: cat.title,
    categorySlug: cat.slug,
    regionName: "",
    regionSlug: "",
    siblingRegions: states.map((state) => ({
      name: state.stateFull,
      slug: state.slug,
    })),
  });
  const intro = sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(cat.description, ctx), internalLinks, {
    maxLinks: 4,
  }));
  const customSchema = parseJsonSchema(cat.jsonSchema);
  const breadcrumbs = [
    { name: "Home", url: `${SITE_URL}/` },
    { name: cat.title, url: geoCategoryUrl(cat.slug) },
  ];
  const itemLists = states.length
    ? [
        {
          name: cat.title,
          description: renderLocalizedContent(cat.metaDesc || cat.description, {}),
          items: states.map((state) => ({
            name: state.stateFull,
            url: geoRegionUrl(cat.slug, state.slug),
          })),
        },
      ]
    : [];

  /* Custom single page template: per-category assignment → default template →
     null (legacy layout below). Resolution is try/catch-wrapped in the module
     so a missing table or stale client still renders the default page. */
  const template = await resolveGeoCategoryTemplate(cat.id);

  if (template) {
    const { blocks, containerSettings } = parseGeoCategoryTemplateData(template.data);

    if (blocks.length > 0) {
      const [contentRows, listingPage] = await Promise.all([
        repo.getCategoryRegionContent({ categoryId: cat.id }),
        getListingPage(repo, { categoryId: cat.id, regionId: "ALL" }),
      ]);

      const faq = resolveCanonicalGeoFaqs(contentRows, cat.faq, {});

      const listings = listingPage.visible.map((l) => ({
        id: l.id,
        title: l.title,
        slug: l.slug,
        href: `/listing/${l.slug}/`,
        summary: renderLocalizedContent(l.summary, {}),
        city: l.city,
        state: l.state,
        image: l.avatarImage ? `/api/assets/${l.avatarImage}/` : null,
        tier: l.tier,
      }));

      const geo: GeoBindingData = {
        category: {
          title: cat.title,
          slug: cat.slug,
          // Parent page has no region ctx — strip region tokens exactly like the
          // legacy layout's `intro` above (renderLocalizedContent with {}).
          description: intro,
          resolvedIntro: intro,
          resolvedDescription: "",
          parentContent: intro,
          alternativeIntro: "",
          stateAlternativeIntro: sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(cat.stateInit, ctx), internalLinks, {
            maxLinks: 2,
          })),
          cityAlternativeIntro: sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(cat.cityInit, ctx), internalLinks, {
            maxLinks: 2,
          })),
          stateContent: sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(cat.stateDesc, ctx), internalLinks, {
            maxLinks: 2,
          })),
          cityContent: sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(cat.cityDesc, ctx), internalLinks, {
            maxLinks: 2,
          })),
          stateInit: sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(cat.stateInit, ctx), internalLinks, {
            maxLinks: 2,
          })),
          cityInit: sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(cat.cityInit, ctx), internalLinks, {
            maxLinks: 2,
          })),
          metaDesc: cat.metaDesc,
          seoTitle: cat.seoTitle,
          focusKeyphrase: cat.focusKeyphrase,
        },
        pageKind: "parent",
        region: null,
        categoryUrl: geoCategoryUrl(cat.slug),
        heroImage: heroImage ? `/api/assets/${heroImage.imageAssetId}/` : null,
        heroImageAlt: heroImage?.alt || heroImage?.title || null,
        heroImageCaption: heroImage?.caption || null,
        stateImage: null,
        cityImage: null,
        statesCount: states.length,
        listingsCount: listings.length,
      };

      const stateLinks = states.map((s) => ({
        slug: s.slug,
        state: s.state,
        stateFull: s.stateFull,
        // In-page nav links stay relative (matches the legacy layout); the
        // absolute geoRegionUrl is reserved for JSON-LD above.
        url: `/g/${category}/${s.slug}/`,
        cities: (citiesByState.get(s.state) ?? []).map((city) => ({
          slug: city.slug,
          name: city.city ?? city.stateFull,
          url: `/g/${category}/${city.slug}/`,
        })),
      }));

      const relatedTopics = (await repo.getCategories())
        .filter((c) => c.id !== cat.id)
        .slice(0, 8)
        .map((c) => ({ slug: c.slug, title: c.title, url: `/g/${c.slug}/` }));

      const autoJsonLd = await geoAutoJsonLdHtml({
        page: {
          url: geoCategoryUrl(cat.slug),
          name: renderLocalizedContent(cat.seoTitle || cat.title, {}),
          description: renderLocalizedContent(cat.metaDesc || cat.description, {}),
        },
        breadcrumbs,
        itemLists,
        faqs: hasBlockOfType(blocks, "geoFaq") ? faq : [],
        customSchema,
      });

      return (
        <div>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: autoJsonLd }} />
          <GeoCategoryTemplateRenderer
            blocks={blocks as unknown as Block[]}
            containerSettings={containerSettings}
            geo={geo}
            states={stateLinks}
            topics={relatedTopics}
            faq={faq}
            listings={listings}
          />
        </div>
      );
    }
  }

  // Legacy fallback (no template / empty blocks): still honor the category's
  // container width so the page never renders edge-to-edge.
  const containerStyle = await resolveGeoCategoryContainerStyle(cat.id);
  const autoJsonLd = await geoAutoJsonLdHtml({
    page: {
      url: geoCategoryUrl(cat.slug),
      name: cat.seoTitle?.trim() || cat.title,
      description: renderLocalizedContent(cat.metaDesc || cat.description, {}),
    },
    breadcrumbs,
    itemLists,
    customSchema,
  });

  return (
    <div style={containerStyle}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: autoJsonLd }} />

      <p className="text-sm text-zinc-500">
        <Link href="/" className="hover:text-zinc-800">
          Directory
        </Link>{" "}
        / <span className="text-zinc-700">{cat.title}</span>
      </p>

      {heroImage && (
        <figure className="mt-4 max-w-3xl">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
            <Image
              src={`/api/assets/${heroImage.imageAssetId}/`}
              alt={heroImage.alt || heroImage.title || ""}
              title={heroImage.title || undefined}
              fill
              sizes="(min-width: 1024px) 768px, 100vw"
              className="object-cover"
            />
          </div>
          {heroImage.caption && (
            <figcaption className="mt-2 text-xs text-zinc-500">{heroImage.caption}</figcaption>
          )}
        </figure>
      )}

      <div
        className="prose-sm mt-4 max-w-3xl text-zinc-700"
        dangerouslySetInnerHTML={{ __html: intro }}
      />

      <h2 className="mt-10 text-xl font-semibold text-zinc-900">
        Programs by state
      </h2>

      {states.length === 0 ? (
        <p className="mt-4 text-zinc-500">No state guides published yet.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {states.map((s) => {
            const stateCities = citiesByState.get(s.state) ?? [];
            return (
              <li key={s.id}>
                <details className="rounded-lg border border-zinc-200 bg-white">
                  <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 font-medium text-zinc-800">
                    <span>{s.stateFull}</span>
                    <span className="text-xs font-normal text-zinc-400">
                      {stateCities.length > 0
                        ? `${stateCities.length} ${stateCities.length === 1 ? "city" : "cities"}`
                        : "View"}
                    </span>
                  </summary>
                  <div className="border-t border-zinc-100 px-4 py-3">
                    <Link
                      href={`/g/${category}/${s.slug}/`}
                      className="text-sm font-medium text-blue-600 hover:underline"
                    >
                      All {s.stateFull} programs ›
                    </Link>
                    {stateCities.length > 0 ? (
                      <ul className="mt-2 space-y-1">
                        {stateCities.map((city) => (
                          <li key={city.id}>
                            <Link
                              href={`/g/${category}/${city.slug}/`}
                              className="text-sm text-zinc-700 hover:text-blue-600 hover:underline"
                            >
                              {city.city ?? city.stateFull}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-xs text-zinc-400">No city pages yet</p>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}