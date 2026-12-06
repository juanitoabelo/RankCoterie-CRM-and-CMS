import Link from "next/link";
import { notFound } from "next/navigation";
import { getRegionWidget } from "../actions";
import DeleteRegionWidgetButton from "../DeleteRegionWidgetButton";

export const revalidate = 0;

export default async function RegionWidgetViewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const widget = await getRegionWidget(id);
  if (!widget) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/regions" className="hover:text-zinc-700">Regions</a> /{" "}
        <a href="/admin/regions/widgets" className="hover:text-zinc-700">Global Region Widgets</a> /{" "}
        <span className="text-zinc-700">{widget.title}</span>
      </p>
      <div className="mt-1 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">{widget.title}</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Token: <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-800">{`{{ ${widget.tokenName} }}`}</code>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href={`/admin/regions/widgets/${widget.id}/edit`} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700">
            Edit
          </Link>
          <DeleteRegionWidgetButton id={widget.id} title={widget.title} redirectTo="/admin/regions/widgets" />
        </div>
      </div>

      <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-medium text-zinc-800">Content</h2>
        <div className="prose prose-sm mt-4 max-w-none" dangerouslySetInnerHTML={{ __html: widget.content || "<p class='text-zinc-400'>No content.</p>" }} />
      </div>
    </div>
  );
}
