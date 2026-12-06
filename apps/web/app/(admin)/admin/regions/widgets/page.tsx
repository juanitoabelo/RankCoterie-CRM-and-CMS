import Link from "next/link";
import { listRegionWidgets } from "./actions";
import DeleteRegionWidgetButton from "./DeleteRegionWidgetButton";

export const revalidate = 0;

export default async function RegionWidgetsPage() {
  const widgets = await listRegionWidgets();

  return (
    <div className="mx-auto max-w-5xl">
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/regions" className="hover:text-zinc-700">Regions</a> /{" "}
        <span className="text-zinc-700">Global Region Widgets</span>
      </p>
      <div className="mt-1 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Global Region Widgets</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Global reusable widgets. Use <code className="rounded bg-zinc-100 px-1">{"{{ token_name }}"}</code> in any Region Content Box 1 or 2.
          </p>
        </div>
        <Link
          href="/admin/regions/widgets/new"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
        >
          Add New Widget
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Token</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {widgets.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                  No Region Widgets yet.
                </td>
              </tr>
            ) : (
              widgets.map((widget) => (
                <tr key={widget.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3 font-medium text-zinc-900">{widget.title}</td>
                  <td className="px-4 py-3">
                    <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-800">
                      {`{{ ${widget.tokenName} }}`}
                    </code>
                  </td>
                  <td className="px-4 py-3 text-zinc-500">{widget.updatedAt.toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <Link href={`/admin/regions/widgets/${widget.id}`} className="text-blue-600 hover:underline">View</Link>
                      <Link href={`/admin/regions/widgets/${widget.id}/edit`} className="text-amber-700 hover:underline">Edit</Link>
                      <DeleteRegionWidgetButton id={widget.id} title={widget.title} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
