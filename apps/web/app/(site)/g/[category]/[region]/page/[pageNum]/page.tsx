import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCatalogRepo } from "@/lib/directory/catalog";
import { filterIndexableRegions, resolveRegionPageIndexable } from "@/lib/directory/indexGate";
import { resolveCategoryContent } from "@/lib/directory/resolveContent";
import { regionContext, renderLocalizedContent } from "@/lib/localization/render";
import {
  SITE_URL,
  geoCategoryUrl,
  geoRegionPageUrl,
  geoRegionUrl,
  parseJsonSchema,
  regionDescription,
  regionDisplayName,
  regionPageGeoMetadata,
} from "@/lib/seo/geoCategorySeo";
import { geoAutoJsonLdHtml } from "@/lib/seo/geoAutoPageSchema";
import { buildGeoInternalLinks, injectInternalLinks } from "@/lib/seo/internalLinks";
import { resolveRegionHeading } from "@/lib/seo/geo-tokens";
import { resolveGeoCategoryContainerStyle } from "@/modules/geo-category-template";
import { resolveRegionFaqs, resolveRegionTemplateView } from "@/lib/directory/regionTemplate";
import GeoCategoryTemplateRenderer from "@/components/admin/geo-category-template-builder/GeoCategoryTemplateRenderer";
import RegionListings from "@/components/RegionListings";

export const revalidate = 3600;

interface Props {
  params: Promise<{ category: string; region: string; pageNum: string }>;
}

export async function generateStaticParams() {
  const repo = await getCatalogRepo();
  const categories = await repo.getCategories();
  const regions = await repo.getRegions();
  // Page 1 lives at /g/{cat}/{region}/ — only numbers 2..k are generated statically.
  const pages = categories.flatMap((c) =>
    regions.map((r) => ({
      category: c.slug,
      region: r.slug,
      pageNum: "2",
    })),
  );
  return pages;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, region, pageNum } = await params;
  const repo = await getCatalogRepo();
  const [cat, reg] = await Promise.all([
    repo.getCategoryBySlug(category),
    repo.getRegionBySlug(region),
  ]);
  if (!cat || !reg) return {};
  const pageNumInt = Number.parseInt(pageNum, 10) || 2;
  // Index gate: region must earn it AND listings must spill onto this page
  // (otherwise /page/2/ is a clamped duplicate of page 1).
  const indexable = await resolveRegionPageIndexable(repo, cat.id, reg, pageNumInt);
  return regionPageGeoMetadata(cat, reg, pageNumInt, { indexable });
}

export default async function RegionPagePaginated({ params }: Props) {
  const { category, region, pageNum } = await params;
  const resolvedPage = Number.parseInt(pageNum, 10);
  if (!Number.isInteger(resolvedPage) || resolvedPage < 2) notFound();

  const repo = await getCatalogRepo();
  const [cat, reg] = await Promise.all([
    repo.getCategoryBySlug(category),
    repo.getRegionBySlug(region),
  ]);
  if (!cat || !reg) notFound();

  const ctx = {
    ...regionContext(reg.city ? `${reg.city}, ${reg.state}` : reg.stateFull, reg.slug),
    categoryName: cat.title,
  };
  const customSchema = parseJsonSchema(cat.jsonSchema);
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
  const introHtml = injectInternalLinks(renderLocalizedContent(resolved.intro, ctx), internalLinks, {
    maxLinks: 4,
  });
  const descHtml = injectInternalLinks(renderLocalizedContent(resolved.description, ctx), internalLinks, {
    maxLinks: 2,
  });
  const faqs = resolveRegionFaqs(contents, reg, ctx);
  const heroImage = await repo.getCategoryImage(
    cat.id,
    reg.city === null ? "STATE" : "CITY",
    reg.id,
  );
  const autoJsonLd = await geoAutoJsonLdHtml({
    page: {
      url: geoRegionPageUrl(cat.slug, reg.slug, resolvedPage),
      name: `${resolveRegionHeading(null, {
        regionName: ctx.regionName ?? "",
        regionUrlPart: reg.slug,
        categoryName: cat.title,
      })} - Page ${resolvedPage}`,
      description: regionDescription(cat, ctx),
    },
    breadcrumbs: [
      { name: "Home", url: `${SITE_URL}/` },
      { name: cat.title, url: geoCategoryUrl(cat.slug) },
      { name: ctx.regionName ?? reg.slug, url: geoRegionUrl(cat.slug, reg.slug) },
      { name: `Page ${resolvedPage}`, url: geoRegionPageUrl(cat.slug, reg.slug, resolvedPage) },
    ],
    faqs,
    customSchema,
  });

  function relatedLinks(listings: Array<{ title: string; slug: string }>) {
    return buildGeoInternalLinks({ ...internalLinkInput, listings }).slice(0, 8);
  }

  const templateView = await resolveRegionTemplateView({
    repo,
    cat,
    reg,
    ctx,
    introHtml,
    descHtml,
    faqs,
    heroImage,
  });

  if (templateView) {
    const contextualLinks = relatedLinks(
      templateView.listings.map((listing) => ({ title: listing.title, slug: listing.slug })),
    );

    return (
      <div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: autoJsonLd }} />
        <GeoCategoryTemplateRenderer
          blocks={templateView.blocks}
          containerSettings={templateView.containerSettings}
          geo={templateView.geo}
          states={templateView.states}
          faq={templateView.faq}
          listings={templateView.listings}
          listingsSlot={
            <RegionListings
              categorySlug={cat.slug}
              regionSlug={reg.slug}
              categoryId={cat.id}
              regionId={reg.id}
              regionCtx={ctx}
              page={resolvedPage}
            />
          }
          relatedLinks={contextualLinks}
        />
      </div>
    );
  }

  const containerStyle = await resolveGeoCategoryContainerStyle(cat.id);
  const legacyLinks = relatedLinks([]);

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
        /{" "}
        <Link href={`/g/${cat.slug}/${reg.slug}/`} className="hover:text-zinc-800">
          {ctx.regionName}
        </Link>{" "}
        / <span className="text-zinc-700">page {resolvedPage}</span>
      </p>

      {legacyLinks.length > 0 && (
        <section className="mt-8" aria-label="Related guides">
          <h2 className="text-lg font-semibold text-zinc-900">Explore more</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {legacyLinks.map((link) => (
              <li key={`${link.phrase}-${link.url}`}>
                <a
                  href={link.url}
                  className="inline-block rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-700 hover:border-zinc-300"
                >
                  {link.phrase}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <RegionListings
        categorySlug={cat.slug}
        regionSlug={reg.slug}
        categoryId={cat.id}
        regionId={reg.id}
        regionCtx={ctx}
        page={resolvedPage}
      />
    </div>
  );
}