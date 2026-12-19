import { getArticleCreateData } from "@/modules/content";
import ArticleForm from "@/components/admin/ArticleForm";

export const revalidate = 0;

const secondaryLinkCls =
  "inline-flex shrink-0 items-center rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50";
const primaryLinkCls =
  "inline-flex shrink-0 items-center rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800";

export default async function ArticlesAdminPage() {
  const { categories, authors, tags } = await getArticleCreateData();
  const formCategories = categories.map((c) => ({
    id: c.id,
    slug: c.slug,
    title: c.title,
  }));

  return (
    <div>
      <p className="text-sm text-zinc-500">
        Admin / <span className="text-zinc-700">Articles</span>
      </p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">New Article</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600">
            Create an article. Use <code className="rounded bg-zinc-100 px-1">{"{{region}}"}</code> tokens
            in the body to auto-localize content per region.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a href="/admin/articles/list" className={secondaryLinkCls}>
            View List of Articles
          </a>
          <a href="/admin/articles" className={primaryLinkCls} aria-current="page">
            Create New Article
          </a>
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-medium text-zinc-900">Article content</h2>
        <ArticleForm
          article={null}
          categories={formCategories}
          authors={authors}
          tags={tags}
          submitLabel="Create article"
        />
      </div>
    </div>
  );
}
