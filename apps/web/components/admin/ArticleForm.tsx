"use client";

import { useState, useTransition } from "react";
import {
  createArticle,
  updateArticle,
  type ActionResult,
} from "@/app/(admin)/admin/articles/actions";
import RichTextEditor from "./page-builder/RichTextEditor";
import SeoFields, { DEFAULT_SEO_DATA, type SeoData } from "./SeoFields";
import ImageUploader from "@/components/admin/ImageUploader";
import CustomFieldsEditor from "@/components/admin/custom-fields/CustomFieldsEditor";
import { slugify } from "@/lib/slugify";

export interface ArticleFormCategory {
  id: string;
  slug: string;
  title: string;
}

export interface ArticleFormAuthor {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
}

export interface ArticleFormTag {
  id: string;
  name: string;
}

export interface ArticleFormArticle {
  id: string;
  title: string;
  slug: string;
  body: string;
  metaDesc: string | null;
  featuredImageAssetId?: string | null;
  categoryId: string | null;
  categoryIds?: string[];
  authorId?: string | null;
  authorName?: string | null;
  tagNames?: string[];
  status: string;
  seoTitle: string | null;
  metaKeywords: string | null;
  focusKeyphrase: string | null;
  ogImage: string | null;
  canonicalUrl: string | null;
  robotsIndex: boolean;
  robotsFollow: boolean;
  jsonSchema: string | null;
}

const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";
const labelCls = "block text-sm font-medium text-zinc-800";
const STATUSES = ["DRAFT", "SCHEDULED", "LIVE", "DISABLED"];

const TOKEN_HELP = [
  { token: "{{region}}", desc: "Sacramento, CA" },
  { token: "{{in region}}", desc: "in Sacramento, CA" },
  { token: "{{around region}}", desc: "around Sacramento, CA" },
  { token: "{{near region}}", desc: "near Sacramento, CA" },
  { token: "{{catname}}", desc: "Category name" },
  { token: "{{in catname}}", desc: "in Category name" },
];

export default function ArticleForm({
  article,
  categories,
  authors = [],
  tags = [],
  submitLabel,
}: {
  article: ArticleFormArticle | null;
  categories: ArticleFormCategory[];
  authors?: ArticleFormAuthor[];
  tags?: ArticleFormTag[];
  submitLabel: string;
}) {
  const [message, setMessage] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [showTokens, setShowTokens] = useState(false);
  const [body, setBody] = useState(article?.body ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(article?.slug));
  const initialCategoryIds =
    article?.categoryIds && article.categoryIds.length > 0
      ? article.categoryIds
      : article?.categoryId
        ? [article.categoryId]
        : [];
  const [selectedCategories, setSelectedCategories] = useState<string[]>(initialCategoryIds);
  const [selectedAuthorId, setSelectedAuthorId] = useState(article?.authorId ?? "");
  const [tagNames, setTagNames] = useState<string[]>(article?.tagNames ?? []);
  const [tagInput, setTagInput] = useState("");

  const addTag = (raw: string) => {
    const name = raw.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!name) return;
    setTagNames((prev) =>
      prev.some((t) => t.toLowerCase() === name.toLowerCase()) ? prev : [...prev, name],
    );
    setTagInput("");
  };
  const removeTag = (name: string) => {
    setTagNames((prev) => prev.filter((t) => t !== name));
  };
  const toggleCategory = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    );
  };
  const [seoData, setSeoData] = useState<SeoData>({
    seoTitle: article?.seoTitle ?? "",
    metaDesc: article?.metaDesc ?? "",
    metaKeywords: article?.metaKeywords ? JSON.parse(article.metaKeywords) : [],
    focusKeyphrase: article?.focusKeyphrase ?? "",
    ogImage: article?.ogImage ?? "",
    canonicalUrl: article?.canonicalUrl ?? "",
    robotsIndex: article?.robotsIndex ?? true,
    robotsFollow: article?.robotsFollow ?? true,
    jsonSchema: article?.jsonSchema ?? "",
  });

  const action = article
    ? updateArticle.bind(null, article.id)
    : createArticle;

  const onSubmit = (formData: FormData) => {
    formData.set("body", body);
    formData.delete("categoryIds");
    for (const categoryId of selectedCategories) formData.append("categoryIds", categoryId);
    formData.set("authorId", selectedAuthorId);
    formData.set("tags", JSON.stringify(tagNames));
    // Inject SEO data into formData
    formData.set("seoTitle", seoData.seoTitle);
    formData.set("metaDesc", seoData.metaDesc);
    formData.set("metaKeywords", JSON.stringify(seoData.metaKeywords));
    formData.set("focusKeyphrase", seoData.focusKeyphrase);
    formData.set("ogImage", seoData.ogImage);
    formData.set("canonicalUrl", seoData.canonicalUrl);
    formData.set("robotsIndex", seoData.robotsIndex ? "true" : "false");
    formData.set("robotsFollow", seoData.robotsFollow ? "true" : "false");
    formData.set("jsonSchema", seoData.jsonSchema);
    setMessage(null);
    startTransition(async () => {
      const res = await action(formData);
      setMessage(res);
    });
  };

  return (
    <form action={onSubmit} className="space-y-6">
      {message && (
        <p className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
          {message.ok ? "Saved." : message.error}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Title *</label>
          <input
            name="title"
            required
            defaultValue={article?.title ?? ""}
            className={inputCls}
            onChange={(e) => {
              if (!slugTouched) setSlug(slugify(e.target.value));
            }}
          />
        </div>
        <div>
          <label className={labelCls}>Slug (URL)</label>
          <input
            name="slug"
            value={slug}
            className={inputCls}
            placeholder="auto-generated from title"
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
          />
        </div>
      </div>

      {article && (
        <div>
          <label className={labelCls}>Status</label>
          <select name="status" defaultValue={article.status} className="mt-1 w-48 rounded-lg border border-zinc-300 px-3 py-2 text-sm">
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between">
          <label className={labelCls}>Body * (HTML — tokens supported)</label>
          <button
            type="button"
            onClick={() => setShowTokens(!showTokens)}
            className="text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-700"
          >
            {showTokens ? "Hide tokens" : "Show tokens"}
          </button>
        </div>
        {showTokens && (
          <div className="mt-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <p className="text-xs font-medium text-zinc-600">Available tokens:</p>
            <div className="mt-1 grid grid-cols-3 gap-1">
              {TOKEN_HELP.map((t) => (
                <div key={t.token} className="text-xs">
                  <code className="font-mono text-zinc-800">{t.token}</code>
                  <span className="ml-1 text-zinc-500">→ {t.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-1">
          <RichTextEditor
            value={body}
            onChange={setBody}
            showSource
            minHeight={240}
            placeholder="Write your article content here. Use {{region}} to localize."
          />
          <input type="hidden" name="body" value={body} />
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 p-4">
        <h3 className="text-sm font-medium text-zinc-800">Categories</h3>
        <p className="mt-1 text-xs text-zinc-500">Select one or more categories for this article.</p>
        <div className="mt-3 grid max-h-56 gap-1 overflow-y-auto rounded-lg border border-zinc-200 bg-white p-2 sm:grid-cols-2">
          {categories.length === 0 && (
            <p className="text-xs text-zinc-500">No categories found.</p>
          )}
          {categories.map((c) => {
            const checked = selectedCategories.includes(c.id);
            return (
              <label
                key={c.id}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCategory(c.id)}
                  className="h-4 w-4 rounded border-zinc-300"
                />
                <span>{c.title}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 p-4">
        <h3 className="text-sm font-medium text-zinc-800">Featured image</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Recommended dimensions: 1200 × 630 px (1.91:1 landscape).
        </p>
        <div className="mt-3">
          <ImageUploader
            name="featuredImageAssetId"
            label="Upload featured image"
            currentAssetId={article?.featuredImageAssetId ?? null}
          />
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 p-4">
        <h3 className="text-sm font-medium text-zinc-800">Tags</h3>
        <p className="mt-1 text-xs text-zinc-500">
          Type a tag and press Enter or comma to add it. Click a tag to remove it.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-zinc-300 px-2 py-1.5">
          {tagNames.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => removeTag(name)}
              title={`Remove ${name}`}
              className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-200"
            >
              {name} <span aria-hidden="true">×</span>
            </button>
          ))}
          <input
            value={tagInput}
            onChange={(e) => {
              const value = e.target.value;
              if (value.includes(",")) {
                const parts = value.split(",");
                parts.slice(0, -1).forEach(addTag);
                setTagInput(parts[parts.length - 1]);
              } else {
                setTagInput(value);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                addTag(tagInput);
              } else if (e.key === "Backspace" && tagInput === "" && tagNames.length > 0) {
                removeTag(tagNames[tagNames.length - 1]);
              }
            }}
            onBlur={() => addTag(tagInput)}
            placeholder={tagNames.length === 0 ? "Add tags…" : "Add another tag…"}
            className="min-w-[140px] flex-1 border-0 bg-transparent px-1 py-1 text-sm outline-none"
          />
        </div>
        {tags.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-zinc-500">Existing:</span>
            {tags
              .filter((t) => !tagNames.some((n) => n.toLowerCase() === t.name.toLowerCase()))
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => addTag(t.name)}
                  className="rounded-full border border-zinc-200 px-2 py-0.5 text-xs text-zinc-600 hover:border-zinc-300 hover:text-zinc-900"
                >
                  + {t.name}
                </button>
              ))}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-zinc-200 p-4">
        <h3 className="text-sm font-medium text-zinc-800">Author</h3>
        <p className="mt-1 text-xs text-zinc-500">Choose the author shown for this article.</p>
        <select
          name="authorId"
          value={selectedAuthorId}
          onChange={(e) => setSelectedAuthorId(e.target.value)}
          className="mt-3 w-full max-w-sm rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        >
          <option value="">None</option>
          {authors.map((u) => {
            const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.email;
            return (
              <option key={u.id} value={u.id}>
                {name}
              </option>
            );
          })}
        </select>
        {article?.authorName && !article.authorId && (
          <p className="mt-2 text-xs text-zinc-500">
            Current text author: {article.authorName}. Select a staff user to replace it.
          </p>
        )}
      </div>

      <CustomFieldsEditor contentType="article" recordId={article?.id} />

      {/* SEO Section */}
      <div>
        <h3 className="mb-3 text-sm font-medium text-zinc-900">SEO &amp; Social</h3>
        <SeoFields data={seoData} onChange={setSeoData} slugPreview={slug || article?.slug} />
      </div>

      {/* Save */}
      <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
        >
          {isPending ? "Saving..." : submitLabel}
        </button>
        <p className="text-xs text-zinc-500">
          Saves article content, SEO metadata, and JSON schema together.
        </p>
      </div>
    </form>
  );
}
