import Link from "next/link";
import { notFound } from "next/navigation";
import { getGeoCategory } from "../../actions";
import { listGeoCategoryTemplates } from "../../../geo-category-template/actions";
import { getCatalogRepo } from "@/lib/directory/catalog";
import { filterIndexableRegions } from "@/lib/directory/indexGate";
import { buildGeoSchemaPreviews } from "@/lib/seo/geoSchemaPreview";
import { loadPublicCompanyIdentity } from "@/lib/seo/publicCompanyIdentity";
import { SITE_URL } from "@/lib/seo/geoCategorySeo";
import { getGeoCategoryTemplateAssignment, parseGeoCategoryTemplateData } from "@/modules/geo-category-template";

export const revalidate = 0;

export default async function GeoCategorySchemaPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const repo = await getCatalogRepo();
  const [category, templates, assignment, catalogCategories, allRegions, contentRows, organization] =
    await Promise.all([
      getGeoCategory(id),
      listGeoCategoryTemplates(),
      getGeoCategoryTemplateAssignment(id),
      repo.getCategories(),
      repo.getRegions(),
      repo.getCategoryRegionContent({ categoryId: id }),
      loadPublicCompanyIdentity(),
    ]);
  if (!category) return notFound();

  const catalogCategory = catalogCategories.find((item) => item.slug === category.slug);
  if (!catalogCategory) return notFound();

  const regions = await filterIndexableRegions(repo, category.id, allRegions);
  const assignedTemplate =
    templates.find((template) => template.id === assignment?.geoCategoryTemplateId) ??
    templates.find((template) => template.isDefault) ??
    null;
  const { blocks } = parseGeoCategoryTemplateData(assignedTemplate?.data ?? null);
  const previews = buildGeoSchemaPreviews({
    category: catalogCategory,
    regions,
    contentRows,
    organization,
    templateBlocks: blocks,
  });
  const identityLabel = organization?.name?.trim() || organization?.siteName?.trim() || null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-sm text-zinc-500">
          Admin /{" "}
          <Link href="/admin/geo-categories" className="hover:text-zinc-700">
            GeoCategory Pages
          </Link>{" "}
          /{" "}
          <Link href={`/admin/geo-categories/${category.id}/edit`} className="hover:text-zinc-700">
            {category.title}
          </Link>{" "}
          / Auto JSON-LD
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-zinc-900">
          Auto-generated JSON-LD — {category.title}
        </h1>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
        <p className="font-semibold">Generated automatically at page render time.</p>
        <p className="mt-1">
          Parent, state, city, and pagination pages each emit their own <code>@graph</code>. The
          Schema tab is only for extra custom JSON-LD; it does not need to contain the auto schema.
          Saving this GeoCategory now revalidates all of these public routes immediately.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 text-sm text-zinc-700">
        <p>
          <span className="font-medium text-zinc-900">Site URL:</span> {SITE_URL}
        </p>
        <p className="mt-1">
          <span className="font-medium text-zinc-900">Organization source:</span>{" "}
          {identityLabel
            ? `${identityLabel} (Admin → My Company, with Admin → General fallback)`
            : "Not configured — Organization node is omitted until a company or site title is set."}
        </p>
        <p className="mt-1">
          <span className="font-medium text-zinc-900">Generated previews:</span> {previews.length}
        </p>
      </div>

      {previews.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          No indexable state or city regions are available for this category yet.
        </div>
      ) : (
        previews.map((preview) => (
          <section
            key={preview.kind}
            className="rounded-xl border border-zinc-200 bg-white p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-zinc-900">{preview.label}</h2>
              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-medium text-blue-600 hover:underline"
              >
                Open public page
              </a>
            </div>
            <p className="mt-1 break-all text-xs text-zinc-500">{preview.url}</p>
            <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-zinc-950 p-4 text-xs leading-relaxed text-zinc-100">
              {JSON.stringify(preview.schema, null, 2)}
            </pre>
          </section>
        ))
      )}
    </div>
  );
}
