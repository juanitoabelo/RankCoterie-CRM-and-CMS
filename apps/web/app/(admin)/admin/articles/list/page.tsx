import { getArticlesForAdmin } from "@/modules/content";
import {
  ListToolbar,
  Pagination,
  SortableTh,
  parseListParams,
  sortableSort,
} from "@/components/admin/listing";
import SubmitButton from "@/components/admin/SubmitButton";
import { deleteArticleForm } from "../actions";

export const revalidate = 0;

const SORTABLE = ["title", "slug", "status", "author", "updatedAt", "createdAt"] as const;
const BASE_PATH = "/admin/articles/list";

type SearchParams = Record<string, string | string[] | undefined>;

const secondaryLinkCls =
  "inline-flex shrink-0 items-center rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50";
const primaryLinkCls =
  "inline-flex shrink-0 items-center rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800";

export default async function ArticlesListAdminPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>;
}) {
  const params = parseListParams((await searchParams) ?? {});
  const sort = sortableSort(params.sort, params.dir, SORTABLE);

  const { items: articles, total } = await getArticlesForAdmin({
    q: params.q,
    page: params.page,
    pageSize: params.pageSize,
    sort: sort?.field ?? "",
    dir: sort?.dir ?? "asc",
  });

  return (
    <div>
      <p className="text-sm text-zinc-500">
        Admin / <a href="/admin/articles" className="hover:text-zinc-700">Articles</a> /{" "}
        <span className="text-zinc-700">List</span>
      </p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Articles</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600">
            Manage existing articles. Open an article to edit its content, SEO fields, and region
            variants.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href={BASE_PATH} className={primaryLinkCls} aria-current="page">
            View List of Articles
          </a>
          <a href="/admin/articles" className={secondaryLinkCls}>
            Create New Article
          </a>
        </div>
      </div>

      <ListToolbar basePath={BASE_PATH} params={params} total={total} noun="articles" />

      <div className="mt-4 overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-left text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <SortableTh field="title" label="Title" basePath={BASE_PATH} params={params} />
              <th className="px-4 py-2.5">Category</th>
              <SortableTh field="status" label="Status" basePath={BASE_PATH} params={params} />
              <th className="px-4 py-2.5">Variants</th>
              <SortableTh field="updatedAt" label="Updated" basePath={BASE_PATH} params={params} />
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {articles.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-zinc-400">
                  No articles found.
                </td>
              </tr>
            )}
            {articles.map((a) => (
              <tr key={a.id} className={a.status === "LIVE" ? "" : "opacity-50"}>
                <td className="px-4 py-3 font-medium text-zinc-900">
                  <a
                    href={`/admin/articles/${a.id}/edit`}
                    className="underline underline-offset-2 hover:text-zinc-600"
                  >
                    {a.title}
                  </a>
                </td>
                <td className="px-4 py-3 text-zinc-600">
                  {a.category?.title ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      a.status === "LIVE"
                        ? "bg-emerald-100 text-emerald-700"
                        : a.status === "DRAFT"
                          ? "bg-yellow-100 text-yellow-700"
                          : a.status === "SCHEDULED"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-zinc-100 text-zinc-500"
                    }`}
                  >
                    {a.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-zinc-500">
                  {a._count.variants} region{a._count.variants !== 1 ? "s" : ""}
                </td>
                <td className="px-4 py-3 text-zinc-500">
                  {a.updatedAt.toISOString().slice(0, 10)}
                </td>
                <td className="px-4 py-3 text-right">
                  <form action={deleteArticleForm.bind(null, a.id)}>
                    <SubmitButton
                      pendingText="Deleting…"
                      className="text-xs font-medium text-zinc-500 underline underline-offset-2 hover:text-zinc-800 disabled:no-underline"
                    >
                      Delete
                    </SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Pagination basePath={BASE_PATH} params={params} total={total} />
    </div>
  );
}
