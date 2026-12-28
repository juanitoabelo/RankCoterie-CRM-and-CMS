import Link from "next/link";
import { getCatalogRepo } from "@/lib/directory/catalog";
import { prisma, TENANT_ID } from "@/modules/shared";
import { sanitizeHtml } from "@/lib/style-guide";
import BlockRenderer from "@/components/admin/page-builder/BlockRenderer";
import type { Block } from "@/lib/page-builder/types";
import type { Metadata } from "next";
import { cache } from "react";

// Regenerated in the background at most every 5 minutes and served from the CDN.
export const revalidate = 300;

const getHomepagePage = cache(() =>
  prisma.page.findFirst({
    where: { tenantId: TENANT_ID, isHomepage: true, status: "LIVE" },
  }),
);

export async function generateMetadata(): Promise<Metadata> {
  const homepagePage = await getHomepagePage();
  if (!homepagePage) return {};

  const title = homepagePage.seoTitle || homepagePage.title || homepagePage.name;
  const metaKeywords = homepagePage.metaKeywords
    ? (JSON.parse(homepagePage.metaKeywords) as string[])
    : [];

  return {
    title,
    description: homepagePage.metaDesc ?? undefined,
    keywords: metaKeywords.length > 0 ? metaKeywords : undefined,
    robots: {
      index: homepagePage.robotsIndex,
      follow: homepagePage.robotsFollow,
    },
    alternates: homepagePage.canonicalUrl ? { canonical: homepagePage.canonicalUrl } : undefined,
    openGraph: homepagePage.ogImage
      ? {
          title,
          description: homepagePage.metaDesc ?? undefined,
          images: [{ url: homepagePage.ogImage }],
        }
      : undefined,
  };
}

export default async function HomePage() {
  const homepagePage = await getHomepagePage();

  if (homepagePage) {
    const blocks: Block[] = homepagePage.data ? JSON.parse(homepagePage.data) : [];
    return (
      <div>
        <BlockRenderer blocks={blocks} />
        {homepagePage.jsonSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: homepagePage.jsonSchema }}
          />
        )}
      </div>
    );
  }

  const repo = await getCatalogRepo();
  const [categories, sections, widgets] = await Promise.all([
    repo.getCategories(),
    prisma.section.findMany({ where: { tenantId: TENANT_ID, status: "LIVE" }, orderBy: { order: "asc" } }),
    prisma.widget.findMany({ where: { tenantId: TENANT_ID, active: true, placements: { some: { slot: "HOME", active: true } } }, orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <header className="mb-12">
        <h1 className="text-4xl font-bold tracking-tight text-ink">Christian Programs Directory</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          Trusted, faith-based programs and services, searchable by category and state.
        </p>
      </header>

      <div className="grid gap-6 sm:grid-cols-2">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/g/${c.slug}/`}
            className="group rounded-2xl border border-border bg-paper p-6 transition-transform transition-colors transition-shadow hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none"
          >
            <h2 className="text-xl font-semibold text-ink group-hover:text-accent">{c.title}</h2>
            <p className="mt-2 text-sm text-muted">Browse states &gt;</p>
          </Link>
        ))}
      </div>
      {sections.map((section) => (
        <section key={section.id} className="mt-12 border-t border-border pt-8">
          <h2 className="text-2xl font-semibold text-ink">{section.heading ?? section.title}</h2>
          {section.body && <div className="prose mt-3 max-w-3xl text-muted" dangerouslySetInnerHTML={{ __html: sanitizeHtml(section.body) }} />}
        </section>
      ))}
      {widgets.length > 0 && <aside className="mt-12 grid gap-4 sm:grid-cols-2">{widgets.map((widget) => (
        <article key={widget.id} className="rounded-xl border border-border bg-paper p-5">
          {widget.imageAssetId && <img src={`/api/assets/${widget.imageAssetId}/`} alt="" className="mb-4 max-h-48 w-full object-cover" />}
          <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(widget.html) }} />
          {widget.redirectUrl && <Link href={widget.redirectUrl} className="mt-4 inline-block text-sm font-medium text-accent">Learn more</Link>}
        </article>
      ))}</aside>}
    </div>
  );
}
