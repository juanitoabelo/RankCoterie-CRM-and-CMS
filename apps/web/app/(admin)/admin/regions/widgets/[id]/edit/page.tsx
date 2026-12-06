import { notFound } from "next/navigation";
import { getRegionWidget } from "../../actions";
import EditRegionWidgetForm from "./EditRegionWidgetForm";

export const revalidate = 0;

export default async function EditRegionWidgetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const widget = await getRegionWidget(id);
  if (!widget) notFound();

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/regions" className="hover:text-zinc-700">Regions</a> /{" "}
        <a href="/admin/regions/widgets" className="hover:text-zinc-700">Global Region Widgets</a> /{" "}
        <a href={`/admin/regions/widgets/${widget.id}`} className="hover:text-zinc-700">{widget.title}</a> /{" "}
        <span className="text-zinc-700">Edit</span>
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-zinc-900">Edit Region Widget</h1>
      <EditRegionWidgetForm widget={{ id: widget.id, title: widget.title, tokenName: widget.tokenName, content: widget.content }} />
    </div>
  );
}
