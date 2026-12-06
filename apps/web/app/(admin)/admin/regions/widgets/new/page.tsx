import NewRegionWidgetForm from "./NewRegionWidgetForm";

export const revalidate = 0;

export default function NewRegionWidgetPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/regions" className="hover:text-zinc-700">Regions</a> /{" "}
        <a href="/admin/regions/widgets" className="hover:text-zinc-700">Global Region Widgets</a> /{" "}
        <span className="text-zinc-700">Add New</span>
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-zinc-900">Add New Region Widget</h1>
      <NewRegionWidgetForm />
    </div>
  );
}
