import Link from "next/link";
import { listUrlRedirects } from "@/modules/url-redirects/actions";
import DeleteUrlRedirectButton from "./DeleteUrlRedirectButton";

export const revalidate = 0;

function formatDate(value: Date | null): string {
  return value ? value.toLocaleDateString() : "—";
}

export default async function UrlRedirectsPage() {
  const redirects = await listUrlRedirects();

  return (
    <div className="mx-auto max-w-6xl">
      <p className="text-sm text-zinc-500">
        Admin / <span className="text-zinc-700">System Tools</span> /{" "}
        <span className="text-zinc-700">URL Redirects</span>
      </p>
      <div className="mt-1 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">URL Redirects</h1>
          <p className="mt-2 max-w-3xl text-sm text-zinc-600">
            Send retired or migrated URLs to their new location so old links never
            land on a &ldquo;page not found.&rdquo; Matches are checked on every
            request before routing, so redirects also cover imported content with
            changed slugs.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/admin/url-redirects/import"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Bulk Import
          </Link>
          <Link
            href="/admin/url-redirects/new"
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            Add New Redirect
          </Link>
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200 text-sm">
          <thead className="bg-zinc-50 text-left text-zinc-600">
            <tr>
              <th className="px-4 py-3 font-medium">Source (old URL)</th>
              <th className="px-4 py-3 font-medium">Destination</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Hits</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {redirects.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                  No URL redirects yet. Add one to map an old URL to a new page.
                </td>
              </tr>
            ) : (
              redirects.map((redirect) => (
                <tr key={redirect.id} className="hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-800">
                      {redirect.sourcePath}
                    </code>
                    {redirect.note ? (
                      <p className="mt-1 text-xs text-zinc-400">{redirect.note}</p>
                    ) : null}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-zinc-800">
                    {redirect.destination}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{redirect.statusCode}</td>
                  <td className="px-4 py-3">
                    {redirect.isActive ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Active
                      </span>
                    ) : (
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-500">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-600">{redirect.hitCount}</td>
                  <td className="px-4 py-3 text-zinc-500">
                    {formatDate(redirect.updatedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <Link
                        href={`/admin/url-redirects/${redirect.id}/edit`}
                        className="text-amber-700 hover:underline"
                      >
                        Edit
                      </Link>
                      <DeleteUrlRedirectButton
                        id={redirect.id}
                        sourcePath={redirect.sourcePath}
                      />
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
