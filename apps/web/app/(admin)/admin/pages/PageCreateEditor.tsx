"use client";

import { useCallback, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import PageBuilder from "@/components/admin/page-builder/PageBuilder";
import { ThemeColorsProvider } from "@/components/admin/page-builder/ThemeColorsProvider";
import SeoFields, { type SeoData } from "@/components/admin/SeoFields";
import CustomFieldsEditor from "@/components/admin/custom-fields/CustomFieldsEditor";
import type { PaletteColor } from "@/lib/theme-colors";
import type { Block } from "@/lib/page-builder/types";
import { createPage, type CreatePageResult } from "./actions";

const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";
const labelCls = "block text-sm font-medium text-zinc-800";
const EMPTY_BLOCKS: Block[] = [];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function PageCreateEditor({ themeColors }: { themeColors: PaletteColor[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<CreatePageResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [blocksJson, setBlocksJson] = useState("[]");
  const [seoData, setSeoData] = useState<SeoData>({
    seoTitle: "",
    metaDesc: "",
    metaKeywords: [],
    focusKeyphrase: "",
    ogImage: "",
    canonicalUrl: "",
    robotsIndex: true,
    robotsFollow: true,
    jsonSchema: "",
  });

  const onBlocksChange = useCallback((json: string) => {
    setBlocksJson(json);
  }, []);

  const onSubmit = (formData: FormData) => {
    setMessage(null);
    formData.set("seoTitle", seoData.seoTitle);
    formData.set("metaDesc", seoData.metaDesc);
    formData.set("metaKeywords", JSON.stringify(seoData.metaKeywords));
    formData.set("focusKeyphrase", seoData.focusKeyphrase);
    formData.set("ogImage", seoData.ogImage);
    formData.set("canonicalUrl", seoData.canonicalUrl);
    formData.set("robotsIndex", seoData.robotsIndex ? "true" : "false");
    formData.set("robotsFollow", seoData.robotsFollow ? "true" : "false");
    formData.set("jsonSchema", seoData.jsonSchema);
    formData.set("blocksJson", blocksJson);
    startTransition(async () => {
      const res = await createPage(formData);
      setMessage(res);
      if (res.ok) {
        router.push(`/admin/pages/${res.id}/edit`);
      }
    });
  };

  return (
    <>
      <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-medium text-zinc-900">Page settings</h2>
        <form action={onSubmit} className="mt-4">
          {message && !message.ok && (
            <p className="mb-3 text-sm text-red-600">{message.error}</p>
          )}

          {/* Page Settings */}
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className={labelCls}>Name</label>
              <input
                name="name"
                required
                className={inputCls}
                onChange={(e) => {
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Slug</label>
              <input
                name="slug"
                required
                pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                className={inputCls}
                value={slug}
                placeholder="auto-generated from name"
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
              />
            </div>
            <div>
              <label className={labelCls}>Title</label>
              <input name="title" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select name="status" defaultValue="DRAFT" className={inputCls}>
                <option value="DRAFT">Draft</option>
                <option value="LIVE">Live</option>
                <option value="DISABLED">Disabled</option>
              </select>
            </div>
          </div>

          {/* SEO Section */}
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-medium text-zinc-900">SEO &amp; Social</h3>
            <SeoFields data={seoData} onChange={setSeoData} slugPreview={slug} />
          </div>

          <CustomFieldsEditor contentType="page" />

          {/* Single Save Button for everything */}
          <div className="mt-6 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-lg bg-zinc-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-40"
            >
              {isPending ? "Creating..." : "Create page"}
            </button>
            <p className="text-xs text-zinc-500">
              Saves page settings, page content, SEO metadata, and JSON schema together.
              You can keep editing after the page is created.
            </p>
          </div>
        </form>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 text-sm font-medium text-zinc-900">Page content</h2>
        <ThemeColorsProvider colors={themeColors}>
          <PageBuilder
            pageId=""
            initialBlocks={EMPTY_BLOCKS}
            onBlocksChange={onBlocksChange}
          />
        </ThemeColorsProvider>
      </div>
    </>
  );
}
