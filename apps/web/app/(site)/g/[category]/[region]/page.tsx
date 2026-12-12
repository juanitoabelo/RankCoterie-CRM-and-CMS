import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogRepo } from "@/lib/directory/catalog";
import {
  resolveAlternativeIntro,
  resolveCategoryContent,
  resolveCityAlternativeIntro,
  resolveStateAlternativeIntro,
} from "@/lib/directory/resolveContent";
import { filterIndexableRegions, resolveRegionIndexable } from "@/lib/directory/indexGate";
import { renderLocalizedContent, regionContext } from "@/lib/localization/render";
import {
  SITE_URL,
  geoCategoryUrl,
  geoRegionUrl,
  parseJsonSchema,
  regionDescription,
  regionDisplayName,
  regionGeoMetadata,
} from "@/lib/seo/geoCategorySeo";
import { geoAutoJsonLdHtml } from "@/lib/seo/geoAutoPageSchema";
import { buildGeoInternalLinks, injectInternalLinks } from "@/lib/seo/internalLinks";
import { buildGeoContentTokens } from "@/lib/directory/contentTokens";
import { sanitizeRegionContent } from "@/lib/region-content-sanitizer.server";
import { resolveRegionHeading } from "@/lib/seo/geo-tokens";
import { resolveGeoCategoryContainerStyle } from "@/modules/geo-category-template";
import { resolveRegionFaqs, resolveRegionTemplateView } from "@/lib/directory/regionTemplate";
import { hasBlockOfType } from "@/lib/page-builder/tree";
import GeoCategoryTemplateRenderer from "@/components/admin/geo-category-template-builder/GeoCategoryTemplateRenderer";
import RegionListings from "@/components/RegionListings";
import RegionFilterBar from "@/components/RegionFilterBar";

export const revalidate = 3600;

interface Props {
  params: Promise<{ category: string; region: string }>;
  searchParams: Promise<{ 
    sort?: string; 
    tier?: string; 
    rating?: string;
    page?: string;
  }>;
}

export async function generateStaticParams() {
  const repo = await getCatalogRepo();
  const categories = await repo.getCategories();
  const regions = await repo.getRegions();
  return categories.flatMap((c) => regions.map((r) => ({ category: c.slug, region: r.slug })));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { category, region } = await params;
  const { sort, tier } = await searchParams;
  const repo = await getCatalogRepo();
  const [cat, reg] = await Promise.all([
    repo.getCategoryBySlug(category),
    repo.getRegionBySlug(region),
  ]);
  if (!cat || !reg) return {};
  const indexable = await resolveRegionIndexable(repo, cat.id, reg);
  const metadata = regionGeoMetadata(cat, reg, { indexable });
  const sortLabel = sort ? ` - Sorted by ${sort}` : "";
  const tierLabel = tier ? ` - ${tier}` : "";
  const baseTitle = typeof metadata.title === "string" ? metadata.title : cat.title;
  return { ...metadata, title: `${baseTitle}${sortLabel}${tierLabel}` };
}

export default async function RegionPage({ params, searchParams }: Props) {
  const { category, region } = await params;
  const { sort = "featured", tier, rating, page = "1" } = await searchParams;
  const repo = await getCatalogRepo();
  const [cat, reg] = await Promise.all([
    repo.getCategoryBySlug(category),
    repo.getRegionBySlug(region),
  ]);
  if (!cat || !reg) notFound();

  const [primaryImage, stateImage, cityImage, globalWidgets] = await Promise.all([
    repo.getCategoryImage(cat.id, "PRIMARY"),
    repo.getCategoryImage(cat.id, "STATE", reg.id),
    repo.getCategoryImage(cat.id, "CITY", reg.id),
    repo.getGlobalRegionWidgets ? repo.getGlobalRegionWidgets() : Promise.resolve([]),
  ]);
  const contentTokens = buildGeoContentTokens(globalWidgets, {
    primary: primaryImage,
    state: stateImage,
    city: cityImage,
  });
  const listingCtx = {
    ...regionContext(regionDisplayName(reg), reg.slug),
    categoryName: cat.title,
  };
  const ctx = {
    ...listingCtx,
    contentTokens,
  };
  const regionHeading = resolveRegionHeading(null, {
    regionName: ctx.regionName,
    regionUrlPart: reg.slug,
    categoryName: cat.title,
  });
  const heroImage = reg.city === null ? stateImage : cityImage;

  const allRegions = await repo.getRegions();
  const stateRegion =
    reg.city === null
      ? null
      : allRegions.find((candidate) => candidate.city === null && candidate.state === reg.state) ?? null;
  const siblingRegions =
    reg.city === null
      ? []
      : await filterIndexableRegions(
          repo,
          cat.id,
          allRegions.filter(
            (candidate) =>
              candidate.city !== null &&
              candidate.state === reg.state &&
              candidate.id !== reg.id,
          ),
        );
  const internalLinkInput = {
    categoryTitle: cat.title,
    categorySlug: cat.slug,
    regionName: ctx.regionName ?? "",
    regionSlug: reg.slug,
    stateName: stateRegion?.stateFull ?? null,
    stateRegionSlug: stateRegion?.slug ?? null,
    siblingRegions: siblingRegions.map((candidate) => ({
      name: regionDisplayName(candidate),
      slug: candidate.slug,
    })),
  };
  const internalLinks = buildGeoInternalLinks(internalLinkInput);

  const contents = await repo.getCategoryRegionContent({
    categoryId: cat.id,
    state: reg.state,
    regionId: reg.id,
  });
  const resolved = resolveCategoryContent(cat, reg, contents);
  const introHtml = sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(resolved.intro, ctx), internalLinks, {
    maxLinks: 4,
  }));
  const descHtml = sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(resolved.description, ctx), internalLinks, {
    maxLinks: 2,
  }));
  const alternativeIntroHtml = sanitizeRegionContent(injectInternalLinks(
    renderLocalizedContent(resolveAlternativeIntro(cat, reg, contents), ctx),
    internalLinks,
    { maxLinks: 4 },
  ));
  const stateAlternativeIntroHtml = sanitizeRegionContent(injectInternalLinks(
    renderLocalizedContent(resolveStateAlternativeIntro(cat, reg, contents), ctx),
    internalLinks,
    { maxLinks: 4 },
  ));
  const cityAlternativeIntroHtml = sanitizeRegionContent(injectInternalLinks(
    renderLocalizedContent(resolveCityAlternativeIntro(cat, reg, contents), ctx),
    internalLinks,
    { maxLinks: 4 },
  ));
  const regionBox1Html = sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(reg.custom1, ctx), internalLinks, {
    maxLinks: 2,
  }));
  const regionBox2Html = sanitizeRegionContent(injectInternalLinks(renderLocalizedContent(reg.custom2, ctx), internalLinks, {
    maxLinks: 2,
  }));

  const faqs = resolveRegionFaqs(contents, reg, ctx, cat.faq);

  let cities = reg.city === null ? await repo.getChildRegions(cat.id, reg.state) : [];
  cities = await filterIndexableRegions(repo, cat.id, cities);

  const breadcrumbs = [
    { name: "Home", url: `${SITE_URL}/` },
    { name: cat.title, url: geoCategoryUrl(cat.slug) },
    { name: ctx.regionName ?? reg.slug, url: geoRegionUrl(cat.slug, reg.slug) },
  ];
  const itemLists = cities.length
    ? [
        {
          name: `Cities in ${ctx.regionName ?? reg.slug}`,
          description: regionDescription(cat, ctx),
          items: cities.map((city) => ({
            name: city.city ?? city.slug,
            url: geoRegionUrl(cat.slug, city.slug),
          })),
        },
      ]
    : [];
  const customSchema = parseJsonSchema(cat.jsonSchema);
  const autoJsonLd = await geoAutoJsonLdHtml({
    page: {
      url: geoRegionUrl(cat.slug, reg.slug),
      name: regionHeading,
      description: regionDescription(cat, ctx),
    },
    breadcrumbs,
    itemLists,
    faqs,
    customSchema,
  });

  /* Custom single page template (same resolution as the parent page):
     per-category assignment → default template → null (legacy layout below).
     The geoListings block renders the page's full listings UI (cities chips,
     filter bar, rich cards, pagination) through `listingsSlot`. */
  const templateView = await resolveRegionTemplateView({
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
  });

  if (templateView) {
    // The chips and filter bar can live as template blocks now — when the
    // selected template includes them, keep them out of the listings slot so
    // they render once (in their template position) instead of twice.
    const templateHasChips = hasBlockOfType(templateView.blocks, "geoRegionChips");
    const templateHasFilter = hasBlockOfType(templateView.blocks, "geoFilterBar");
    return (
      <div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: autoJsonLd }} />
        <GeoCategoryTemplateRenderer
          blocks={templateView.blocks}
          containerSettings={templateView.containerSettings}
          geo={templateView.geo}
          states={templateView.states}
          topics={templateView.topics}
          faq={templateView.faq}
          listings={templateView.listings}
          cities={cities.map((c) => ({
            slug: c.slug,
            name: c.city ?? c.slug,
            url: geoRegionUrl(cat.slug, c.slug),
          }))}
          listingsSlot={
            <>
              {!templateHasChips && cities.length > 0 && (
                <div className="mt-8">
                  <h2 className="text-lg font-semibold text-zinc-900">Cities in {ctx.regionName}</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {cities.map((c) => (
                      <li key={c.id}>
                        <Link
                          href={`/g/${cat.slug}/${c.slug}/`}
                          className="inline-block rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-700 hover:border-zinc-300"
                        >
                          {c.city}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!templateHasFilter && (
                <RegionFilterBar
                  categorySlug={cat.slug}
                  regionSlug={reg.slug}
                  currentSort={sort}
                  currentTier={tier ?? ""}
                  currentRating={rating ?? ""}
                />
              )}

              <RegionListings
                categorySlug={cat.slug}
                regionSlug={reg.slug}
                categoryId={cat.id}
                regionId={reg.id}
                regionCtx={listingCtx}
                page={parseInt(page, 10)}
                sort={sort}
                tierFilter={tier}
                ratingFilter={rating}
              />
            </>
          }
        />
      </div>
    );
  }

  // Legacy layout (no template / empty blocks): still honor the category's
  // container width so the page never renders edge-to-edge.
  const containerStyle = await resolveGeoCategoryContainerStyle(cat.id);
  return (
    <div style={containerStyle}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: autoJsonLd }} />

      <p className="text-sm text-zinc-500">
        <Link href="/" className="hover:text-zinc-800">
          Directory
        </Link>{" "}
        /{" "}
        <Link href={`/g/${cat.slug}/`} className="hover:text-zinc-800">
          {cat.title}
        </Link>{" "}
        / <span className="text-zinc-700">{ctx.regionName}</span>
      </p>

      {heroImage && (
        <figure className="mt-4 max-w-3xl">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
            <Image
              src={`/api/assets/${heroImage.imageAssetId}/`}
              alt={heroImage.alt || regionHeading}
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

      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
        {regionHeading}
      </h1>

      <div
        className="prose-sm mt-4 max-w-3xl text-zinc-700"
        dangerouslySetInnerHTML={{ __html: introHtml }}
      />
      {descHtml && (
        <div
          className="mt-3 max-w-3xl text-zinc-600"
          dangerouslySetInnerHTML={{ __html: descHtml }}
        />
      )}

      {(regionBox1Html || regionBox2Html) && (
        <section className="mt-8 max-w-3xl space-y-6" aria-label="Region content">
          {regionBox1Html && <div className="prose-sm text-zinc-700" dangerouslySetInnerHTML={{ __html: regionBox1Html }} />}
          {regionBox2Html && <div className="prose-sm text-zinc-700" dangerouslySetInnerHTML={{ __html: regionBox2Html }} />}
        </section>
      )}

      {faqs.length > 0 && (
        <section className="mt-8 max-w-3xl" aria-label="Frequently asked questions">
          <h2 className="text-lg font-semibold text-zinc-900">Frequently asked questions</h2>
          <dl className="mt-3 space-y-4">
            {faqs.map((f) => (
              <div key={f.q}>
                <dt className="font-medium text-zinc-900">{f.q}</dt>
                <dd className="mt-1 text-sm text-zinc-600">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {cities.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold text-zinc-900">Cities in {ctx.regionName}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {cities.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/g/${cat.slug}/${c.slug}/`}
                  className="inline-block rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-700 hover:border-zinc-300"
                >
                  {c.city}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <RegionFilterBar
        categorySlug={cat.slug}
        regionSlug={reg.slug}
        currentSort={sort}
        currentTier={tier ?? ""}
        currentRating={rating ?? ""}
      />

      <RegionListings
        categorySlug={cat.slug}
        regionSlug={reg.slug}
        categoryId={cat.id}
        regionId={reg.id}
        regionCtx={listingCtx}
        page={parseInt(page, 10)}
        sort={sort}
        tierFilter={tier}
        ratingFilter={rating}
      />
    </div>
  );
}
