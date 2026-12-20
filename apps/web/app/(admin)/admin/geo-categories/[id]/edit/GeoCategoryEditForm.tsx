"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { updateGeoCategory, deleteGeoCategory, deleteGeoCategoryImageForm, type ActionResult } from "../../actions";
import {
  generateAlternateIntroWithAi,
  generateCanonicalGeoCategoryFaqWithAi,
  generateCityAlternateIntroWithAi,
  generateGeoCategoryParentContentWithAi,
} from "../../ai-actions";
import RichTextarea from "@/components/admin/RichTextarea";
import ImageUploader from "@/components/admin/ImageUploader";
import SeoFields, { type SeoData } from "@/components/admin/SeoFields";
import GeoTemplateAssignmentCard from "@/components/admin/geo-category-template-builder/GeoTemplateAssignmentCard";
import { assignGeoCategoryTemplateAction } from "@/app/(admin)/admin/geo-category-template/actions";
import CustomFieldsEditor from "@/components/admin/custom-fields/CustomFieldsEditor";
import GeoCategoryTokenHelp from "@/components/admin/geo-category/GeoCategoryTokenHelp";
import FaqEditor, { type GeoFaqItemInput } from "@/components/admin/geo-category/FaqEditor";
import {
  countWordsFromHtml,
  DEFAULT_ALT_INTRO_MIN_WORDS,
  generateAlternateIntro,
} from "@/lib/admin/geo-category-alt-intro";
import { slugify } from "@/lib/slugify";

function parseKeywords(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

interface GeoCategoryImage {
  id: string;
  position: string;
  imageAssetId: string;
}

interface AltIntro {
  state: string;
  areaPart: string;
  customText: string;
  faq?: unknown;
}

interface CityIntro {
  regionId: string;
  customText: string;
  faq?: unknown;
}

interface AltRow {
  key: number;
  state: string;
  area: string;
  content: string;
  faq: GeoFaqItemInput[];
  revision: number;
  wordCount?: number;
}

interface CityAltRow {
  key: number;
  state: string;
  regionId: string;
  content: string;
  faq: GeoFaqItemInput[];
  revision: number;
  wordCount?: number;
}

interface GeoCategory {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  stateInit?: string | null;
  stateDesc?: string | null;
  cityInit?: string | null;
  cityDesc?: string | null;
  faq?: unknown;
  seoTitle?: string | null;
  metaDesc?: string | null;
  metaKeywords?: string | null;
  focusKeyphrase?: string | null;
  ogImage?: string | null;
  canonicalUrl?: string | null;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  jsonSchema?: string | null;
  author?: string | null;
  authorUser?: { id: string; firstName: string | null; lastName: string | null; email: string } | null;
  images: GeoCategoryImage[];
  regionContent: AltIntro[];
  cityIntros: CityIntro[];
  contentSections: { id: string }[];
}

interface SectionOption {
  id: string;
  title: string;
  status: string;
}

interface StateOption {
  state: string;
  stateFull: string;
}

interface CityRegionOption {
  id: string;
  state: string;
  stateFull: string;
  city: string | null;
  slug: string;
  areaPart: string | null;
}

const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";

const AREA_OPTIONS: { value: string; label: string }[] = [
  { value: "ALL", label: "All — state page (and parent FAQ)" },
  { value: "NORTHERN", label: "Northern" },
  { value: "SOUTHERN", label: "Southern" },
  { value: "EASTERN", label: "Eastern" },
  { value: "WESTERN", label: "Western" },
  { value: "CENTRAL", label: "Central" },
];

function IntroAccordion({
  title,
  count,
  hint,
  dataLpEl,
  children,
}: {
  title: string;
  count: number;
  hint: string;
  dataLpEl: string;
  children: ReactNode;
}) {
  return (
    <details className="rounded-xl border border-zinc-200 bg-white" data-lp-el={dataLpEl}>
      <summary className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-zinc-900 hover:bg-zinc-50">
        <span className="flex min-w-0 flex-col gap-1">
          <span>{title}</span>
          <span className="text-xs font-normal text-zinc-500">{hint}</span>
        </span>
        <span className="shrink-0 text-xs font-normal text-zinc-500">
          {count} {count === 1 ? "intro" : "intros"} <span aria-hidden="true">▾</span>
        </span>
      </summary>
      <div className="space-y-4 border-t border-zinc-200 px-5 py-5">{children}</div>
    </details>
  );
}

function IntroRowAccordion({
  title,
  summary,
  dataLpEl,
  children,
}: {
  title: string;
  summary: string;
  dataLpEl: string;
  children: ReactNode;
}) {
  return (
    <details className="rounded-lg border border-zinc-200" data-lp-el={dataLpEl}>
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50">
        <span>{title}</span>
        <span className="flex items-center gap-2 font-normal text-zinc-500">
          {summary} <span aria-hidden="true">▾</span>
        </span>
      </summary>
      <div className="space-y-3 border-t border-zinc-200 p-4">{children}</div>
    </details>
  );
}

export default function EditGeoCategoryForm({
  category,
  sections,
  states,
  cityRegions,
  geoTemplates = [],
  assignedTemplateId = null,
  altIntroMinWords = DEFAULT_ALT_INTRO_MIN_WORDS,
  regionWidgets = [],
  users = [],
  currentUserId = "",
}: {
  category: GeoCategory;
  sections: SectionOption[];
  states: StateOption[];
  cityRegions: CityRegionOption[];
  geoTemplates?: Array<{ id: string; name: string; layout: string; isDefault: boolean }>;
  assignedTemplateId?: string | null;
  altIntroMinWords?: number;
  regionWidgets?: Array<{ id: string; title: string; tokenName: string }>;
  users?: Array<{ id: string; firstName: string | null; lastName: string | null; email: string }>;
  currentUserId?: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();
  const [aiPending, setAiPending] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [parentAiPending, setParentAiPending] = useState(false);
  const [parentAiError, setParentAiError] = useState<string | null>(null);
  const [competitorResearchNotes, setCompetitorResearchNotes] = useState("");
  const [parentContent, setParentContent] = useState(category.description ?? "");
  const [stateInit, setStateInit] = useState(category.stateInit ?? "");
  const [stateDesc, setStateDesc] = useState(category.stateDesc ?? "");
  const [cityInit, setCityInit] = useState(category.cityInit ?? "");
  const [cityDesc, setCityDesc] = useState(category.cityDesc ?? "");
  const [canonicalFaq, setCanonicalFaq] = useState<GeoFaqItemInput[]>(
    Array.isArray(category.faq) ? (category.faq as GeoFaqItemInput[]) : [],
  );
  const [canonicalFaqAiPending, setCanonicalFaqAiPending] = useState(false);
  const [canonicalFaqAiError, setCanonicalFaqAiError] = useState<string | null>(null);
  const [altRows, setAltRows] = useState<AltRow[]>(() =>
    category.regionContent.map((r, i) => ({
      key: i,
      state: r.state,
      area: r.areaPart,
      content: r.customText ?? "",
      faq: Array.isArray(r.faq) ? r.faq : [],
      revision: 0,
      wordCount: countWordsFromHtml(r.customText),
    })),
  );
  const nextRowId = useRef(category.regionContent.length);
  const [cityAltRows, setCityAltRows] = useState<CityAltRow[]>(() =>
    category.cityIntros.map((r, i) => ({
      key: i,
      state: cityRegions.find((c) => c.id === r.regionId)?.state ?? "",
      regionId: r.regionId,
      content: r.customText ?? "",
      faq: Array.isArray(r.faq) ? r.faq : [],
      revision: 0,
      wordCount: countWordsFromHtml(r.customText),
    })),
  );
  const nextCityRowId = useRef(category.cityIntros.length);
  const [cityAiPending, setCityAiPending] = useState(false);
  const [cityAiError, setCityAiError] = useState<string | null>(null);
  const [categoryTitle, setCategoryTitle] = useState(category.title);
  const [slug, setSlug] = useState(category.slug);
  const [slugTouched, setSlugTouched] = useState(Boolean(category.slug));
  const [authorId, setAuthorId] = useState(category.authorUser?.id || currentUserId || "");
  const [seoData, setSeoData] = useState<SeoData>({
    seoTitle: category.seoTitle ?? "",
    metaDesc: category.metaDesc ?? "",
    metaKeywords: parseKeywords(category.metaKeywords),
    focusKeyphrase: category.focusKeyphrase ?? "",
    ogImage: category.ogImage ?? "",
    canonicalUrl: category.canonicalUrl ?? "",
    robotsIndex: category.robotsIndex ?? true,
    robotsFollow: category.robotsFollow ?? true,
    jsonSchema: category.jsonSchema ?? "",
  });

  const parentImage = category.images.find((i) => i.position === "PRIMARY");
  const stateImage = category.images.find((i) => i.position === "STATE");
  const cityImage = category.images.find((i) => i.position === "CITY");

  function onSubmit(formData: FormData) {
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
    formData.set("authorId", authorId);
    const geoTemplateId = formData.get("geoTemplateId");
    startTransition(async () => {
      const res = await updateGeoCategory(category.id, formData);
      if (!res.ok) {
        setMessage(res);
        return;
      }
      const selected = typeof geoTemplateId === "string" ? geoTemplateId : "";
      if (selected !== (assignedTemplateId ?? "")) {
        const assignRes = await assignGeoCategoryTemplateAction(
          category.id,
          selected === "" ? null : selected,
        );
        if (!assignRes.ok) {
          setMessage(assignRes);
          return;
        }
      }
      setMessage(res);
    });
  }

  function handleDelete() {
    if (!confirm("Are you sure you want to delete this geo category?")) return;
    startTransition(async () => {
      await deleteGeoCategory(category.id);
      router.push("/admin/geo-categories");
    });
  }

  function handleImageDelete(imageId: string) {
    startTransition(async () => {
      await deleteGeoCategoryImageForm(imageId);
      router.refresh();
    });
  }

  function addAltRow() {
    setAltRows((rows) => [
      ...rows,
      { key: nextRowId.current, state: "", area: "", content: "", faq: [], revision: 0, wordCount: 0 },
    ]);
    nextRowId.current += 1;
  }

  function removeAltRow(key: number) {
    setAltRows((rows) => rows.filter((r) => r.key !== key));
  }

  function updateAltRow(key: number, patch: Partial<AltRow>) {
    setAltRows((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  const hasAltIntroSource = Boolean(
    parentContent || stateInit || stateDesc || cityInit || cityDesc,
  );
  const cityStateOptions = Array.from(
    new Map(
      cityRegions.map((r) => [r.state, { state: r.state, stateFull: r.stateFull }] as const),
    ).values(),
  ).sort((a, b) => a.stateFull.localeCompare(b.stateFull));

  function generateParentContentWithAi() {
    if (!categoryTitle.trim()) {
      setParentAiError("Enter the GeoCategory title before generating parent content.");
      return;
    }
    setParentAiError(null);
    setParentAiPending(true);
    startTransition(async () => {
      try {
        const result = await generateGeoCategoryParentContentWithAi({
          categoryId: category.id,
          categoryTitle,
          parentContentHtml: parentContent,
          competitorResearchNotes,
        });
        if (!result.ok) {
          setParentAiError(result.error);
          return;
        }
        setParentContent(result.html);
      } catch (error) {
        setParentAiError(error instanceof Error ? error.message : "AI parent content generation failed.");
      } finally {
        setParentAiPending(false);
      }
    });
  }

  function generateCanonicalFaqWithAi() {
    if (!hasAltIntroSource) return;
    setCanonicalFaqAiError(null);
    setCanonicalFaqAiPending(true);
    startTransition(async () => {
      try {
        const result = await generateCanonicalGeoCategoryFaqWithAi({
          categoryTitle,
          parentContentHtml: parentContent,
          stateIntroHtml: stateInit,
          stateStaticHtml: stateDesc,
          cityIntroHtml: cityInit,
          cityStaticHtml: cityDesc,
        });
        if (!result.ok) {
          setCanonicalFaqAiError(result.error);
          return;
        }
        setCanonicalFaq(result.faq);
      } finally {
        setCanonicalFaqAiPending(false);
      }
    });
  }

  function generateAltIntro(key: number) {
    const row = altRows.find((r) => r.key === key);
    if (!row || !hasAltIntroSource) return;
    const stateName = states.find((s) => s.state === row.state)?.stateFull ?? row.state;
    const result = generateAlternateIntro({
      areaPart: row.area,
      stateName,
      parentContentHtml: parentContent,
      stateIntroHtml: stateInit,
      stateStaticHtml: stateDesc,
      cityIntroHtml: cityInit,
      cityStaticHtml: cityDesc,
      minWords: altIntroMinWords,
    });
    updateAltRow(key, {
      content: result.html,
      wordCount: result.wordCount,
      revision: row.revision + 1,
    });
  }

  function generateAiAltIntro(key: number) {
    const row = altRows.find((r) => r.key === key);
    if (!row || !hasAltIntroSource) return;
    setAiError(null);
    setAiPending(true);
    const stateName = states.find((s) => s.state === row.state)?.stateFull ?? row.state;

    startTransition(async () => {
      try {
        const result = await generateAlternateIntroWithAi({
          areaPart: row.area,
          stateName,
          parentContentHtml: parentContent,
          stateIntroHtml: stateInit,
          stateStaticHtml: stateDesc,
          cityIntroHtml: cityInit,
          cityStaticHtml: cityDesc,
        });
        if (!result.ok) {
          setAiError(result.error);
          return;
        }
        updateAltRow(key, {
          content: result.html,
          wordCount: result.wordCount,
          revision: row.revision + 1,
        });
      } finally {
        setAiPending(false);
      }
    });
  }

  function addCityAltRow() {
    setCityAltRows((rows) => [
      ...rows,
      { key: nextCityRowId.current, state: "", regionId: "", content: "", faq: [], revision: 0, wordCount: 0 },
    ]);
    nextCityRowId.current += 1;
  }

  function removeCityAltRow(key: number) {
    setCityAltRows((rows) => rows.filter((r) => r.key !== key));
  }

  function updateCityAltRow(key: number, patch: Partial<CityAltRow>) {
    setCityAltRows((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function generateCityAltIntro(key: number) {
    const row = cityAltRows.find((r) => r.key === key);
    const region = cityRegions.find((r) => r.id === row?.regionId);
    if (!row || !region || !hasAltIntroSource) return;
    const stateName = states.find((s) => s.state === region.state)?.stateFull ?? region.stateFull;
    const result = generateAlternateIntro({
      areaPart: region.areaPart ?? "",
      cityName: region.city ?? region.slug,
      stateName,
      parentContentHtml: parentContent,
      stateIntroHtml: stateInit,
      stateStaticHtml: stateDesc,
      cityIntroHtml: cityInit,
      cityStaticHtml: cityDesc,
      minWords: altIntroMinWords,
    });
    updateCityAltRow(key, {
      content: result.html,
      wordCount: result.wordCount,
      revision: row.revision + 1,
    });
  }

  function generateCityAiAltIntro(key: number) {
    const row = cityAltRows.find((r) => r.key === key);
    const region = cityRegions.find((r) => r.id === row?.regionId);
    if (!row || !region || !hasAltIntroSource) return;
    setCityAiError(null);
    setCityAiPending(true);
    const stateName = states.find((s) => s.state === region.state)?.stateFull ?? region.stateFull;

    startTransition(async () => {
      try {
        const result = await generateCityAlternateIntroWithAi({
          areaPart: region.areaPart ?? "",
          cityName: region.city ?? region.slug,
          stateName,
          parentContentHtml: parentContent,
          stateIntroHtml: stateInit,
          stateStaticHtml: stateDesc,
          cityIntroHtml: cityInit,
          cityStaticHtml: cityDesc,
        });
        if (!result.ok) {
          setCityAiError(result.error);
          return;
        }
        updateCityAltRow(key, {
          content: result.html,
          wordCount: result.wordCount,
          revision: row.revision + 1,
        });
      } finally {
        setCityAiPending(false);
      }
    });
  }

  return (
    <div className="mx-auto max-w-4xl">
      <p className="text-sm text-zinc-500">
        Admin / <Link href="/admin/geo-categories" className="hover:text-zinc-700">GeoCategory Pages</Link> /{" "}
        <span className="text-zinc-700">{category.title}</span>
      </p>
      <div className="mt-1 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-zinc-900">Edit GeoCategory</h1>
        <div className="flex items-center gap-4">
          <Link
            href={`/admin/geo-categories/${category.id}/schema-preview`}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            View auto JSON-LD
          </Link>
          <a
            href={`/g/${category.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            View GeoCategory
          </a>
        </div>
      </div>

      <form action={onSubmit} className="mt-8 space-y-8">
        <CustomFieldsEditor contentType="geo-category" recordId={category.id} />
        {message && (
          <p className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
            {message.ok ? "Saved. Public /g/* caches revalidated." : message.error}
          </p>
        )}

        {/* Title & Slug */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-800">GeoCategory Title *</label>
            <input
              name="title"
              required
              value={categoryTitle}
              onChange={(event) => {
                setCategoryTitle(event.target.value);
                if (!slugTouched) setSlug(slugify(event.target.value));
              }}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-800">Slug * (lowercase, hyphens)</label>
          <input
            name="slug"
            required
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            className={inputCls}
          />
          <label className="mt-3 block text-sm font-medium text-zinc-800">
            Author / Owner
          </label>
          <select
            name="authorId"
            value={authorId}
            onChange={(e) => setAuthorId(e.target.value)}
            className={inputCls}
          >
            <option value="" disabled>
              -- Select Author --
            </option>
            {users?.map((u) => {
              const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || u.email;
              return (
                <option key={u.id} value={u.id}>
                  {name}
                </option>
              );
            })}
          </select>
        </div>
        </div>

        {/* Parent Page Content */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-zinc-900">Category Parent Page</h2>
            <button
              type="button"
              onClick={generateParentContentWithAi}
              disabled={!categoryTitle.trim() || parentAiPending}
              className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:text-zinc-400"
            >
              {parentAiPending ? "Generating parent content..." : "Generate unique with AI"}
            </button>
          </div>
          <p className="text-xs text-zinc-500">
            Generation uses this title, existing GeoCategory pages, and your Business Brand Voice. Relevant tracked
            competitor-ranking keywords and optional research notes can guide topic coverage; competitor wording is
            never copied.
          </p>
          {parentAiError && <p className="text-xs text-red-600">{parentAiError}</p>}
          <details className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
            <summary className="cursor-pointer text-xs font-medium text-zinc-700">
              Optional competitor topic research
            </summary>
            <label className="mt-3 block text-xs text-zinc-600">
              Add research themes or questions worth covering—not competitor page copy.
              <textarea
                value={competitorResearchNotes}
                onChange={(event) => setCompetitorResearchNotes(event.target.value)}
                maxLength={6000}
                rows={4}
                placeholder="For example: common questions, service comparisons, or useful subtopics competitors address."
                className={`${inputCls} resize-y`}
              />
            </label>
            <p className="mt-1 text-[11px] text-zinc-500">
              These notes guide topic coverage only and are not saved with the GeoCategory.
            </p>
          </details>
          <RichTextarea
            name="description"
            label="Category Parent Content"
            value={parentContent}
            onChange={setParentContent}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="Parent page tokens" />}
          />
          <div className="grid grid-cols-2 gap-4">
            <ImageUploader
              name="parentImageAssetId"
              label="Parent Image"
              hint="Suggested size: 1600 × 900 px (16:9)"
              currentAssetId={parentImage?.imageAssetId}
            />
            {parentImage && (
              <div className="flex items-end">
                <button type="button" onClick={() => handleImageDelete(parentImage.id)} className="text-xs text-red-600 hover:underline">
                  Remove image
                </button>
              </div>
            )}
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-zinc-900">Canonical GeoCategory FAQ</p>
                <p className="mt-1 text-xs text-zinc-500">
                  This FAQ set applies across this GeoCategory. State/city FAQ rows below are optional overrides; leave an override empty to inherit this canonical FAQ.
                </p>
              </div>
              <button
                type="button"
                onClick={generateCanonicalFaqWithAi}
                disabled={!hasAltIntroSource || canonicalFaqAiPending}
                className="rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:cursor-not-allowed disabled:text-zinc-400"
              >
                {canonicalFaqAiPending ? "Generating FAQ..." : "Generate canonical FAQ with AI"}
              </button>
            </div>
            {canonicalFaqAiError && <p className="mt-2 text-xs text-red-600">{canonicalFaqAiError}</p>}
            <div className="mt-3">
              <FaqEditor prefix="canonicalFaq" items={canonicalFaq} onChange={setCanonicalFaq} />
            </div>
          </div>
        </div>

        {/* Single Page Template Assignment */}
        <GeoTemplateAssignmentCard
          categoryId={category.id}
          templates={geoTemplates}
          assignedTemplateId={assignedTemplateId}
        />

        {/* State Page */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">GeoCategory State Page</h2>
          <RichTextarea
            name="stateInit"
            label="State Page Content (Intro)"
            value={stateInit}
            onChange={setStateInit}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="State intro tokens" />}
          />
          <RichTextarea
            name="stateDesc"
            label="State Page Content (Static)"
            value={stateDesc}
            onChange={setStateDesc}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="State static content tokens" />}
          />
          <div className="grid grid-cols-2 gap-4">
            <ImageUploader
              name="stateImageAssetId"
              label="State Image"
              hint="Suggested size: 1600 × 900 px (16:9)"
              currentAssetId={stateImage?.imageAssetId}
            />
            {stateImage && (
              <div className="flex items-end">
                <button type="button" onClick={() => handleImageDelete(stateImage.id)} className="text-xs text-red-600 hover:underline">
                  Remove image
                </button>
              </div>
            )}
          </div>
        </div>

        {/* City Page */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">GeoCategory City Page</h2>
          <RichTextarea
            name="cityInit"
            label="City Page Content (Intro)"
            value={cityInit}
            onChange={setCityInit}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="City intro tokens" />}
          />
          <RichTextarea
            name="cityDesc"
            label="City Page Content (Static)"
            value={cityDesc}
            onChange={setCityDesc}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="City static content tokens" />}
          />
          <div className="grid grid-cols-2 gap-4">
            <ImageUploader
              name="cityImageAssetId"
              label="City Image"
              hint="Suggested size: 1600 × 900 px (16:9)"
              currentAssetId={cityImage?.imageAssetId}
            />
            {cityImage && (
              <div className="flex items-end">
                <button type="button" onClick={() => handleImageDelete(cityImage.id)} className="text-xs text-red-600 hover:underline">
                  Remove image
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Alternate Intros */}
        <IntroAccordion
          title="Add Alternate Intros For GeoCategory Pages"
          count={altRows.length}
          hint="State + geographical area overrides"
          dataLpEl="stateAlternateIntroAccordion"
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addAltRow}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              + Add Alternate Intro
            </button>
          </div>
          <p className="text-xs text-zinc-500">
            Choose <strong>All — state page</strong> for the State Page intro and its FAQ. Choose a geographical area to
            override the intro for every city in that state tagged with that area; a per-city intro below wins over it.
            AI generation uses the parent content as context and applies the saved Business Brand Voice. It only uses
            location-specific details supported by the supplied content; add verified local facts when you want a
            genuinely local intro. The {altIntroMinWords}-word threshold is an internal editing target, not an SEO
            requirement or guarantee of indexing. Add FAQ questions on a row to show them in the <strong>Category FAQ</strong> block.
          </p>
          {aiError && <p className="text-xs text-red-600">{aiError}</p>}
          <input type="hidden" name="altCount" value={altRows.length} />

          {altRows.map((row, index) => {
            const stateName = states.find((s) => s.state === row.state)?.stateFull ?? row.state;
            const areaLabel = AREA_OPTIONS.find((a) => a.value === row.area)?.label ?? row.area;
            const summaryParts = [stateName || "No state", areaLabel || "No area"];
            if ((row.wordCount ?? 0) > 0) summaryParts.push(`${row.wordCount} words`);
            return (
              <IntroRowAccordion
                key={row.key}
                title={`Alternate Intro ${index + 1}`}
                summary={summaryParts.join(" · ")}
                dataLpEl="stateAlternateIntroRow"
              >
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => generateAiAltIntro(row.key)}
                    disabled={!hasAltIntroSource || !row.area || aiPending}
                    className="text-xs font-medium text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    {aiPending ? "Generating with AI..." : "Generate unique with AI"}
                  </button>
                  <button
                    type="button"
                    onClick={() => generateAltIntro(row.key)}
                    disabled={!hasAltIntroSource || !row.area}
                    className="text-xs font-medium text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    Generate from parent content
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAltRow(row.key)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              {(row.wordCount ?? 0) > 0 && (
                <p
                  className={`text-xs ${
                    (row.wordCount ?? 0) >= altIntroMinWords ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  {row.wordCount} words —{" "}
                  {(row.wordCount ?? 0) >= altIntroMinWords
                    ? "meets the internal content target."
                    : `below the ${altIntroMinWords}-word internal target; add more parent/state/city content.`}
                </p>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-zinc-800">
                    Alternate Intro for City Pages of Which State?
                  </label>
                  <select
                    name={`altState_${index}`}
                    value={row.state}
                    onChange={(e) => updateAltRow(row.key, { state: e.target.value })}
                    className={inputCls}
                  >
                    <option value="" disabled>--Select State--</option>
                    {states.map((s) => (
                      <option key={s.state} value={s.state}>
                        {s.stateFull} ({s.state})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-800">
                    For City Pages Within Which Geographical Area?
                  </label>
                  <select
                    name={`altArea_${index}`}
                    value={row.area}
                    onChange={(e) => updateAltRow(row.key, { area: e.target.value })}
                    className={inputCls}
                  >
                    <option value="" disabled>--Geographical Area--</option>
                    {AREA_OPTIONS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <RichTextarea
                key={`${row.key}-${row.revision}`}
                name={`altContent_${index}`}
                label="Alternate Intro Content"
                value={row.content}
                onChange={(html) => updateAltRow(row.key, { content: html, wordCount: countWordsFromHtml(html) })}
                placeholder="Write alternate intro content..."
                hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="Alternate intro tokens" />}
              />
              <FaqEditor
                prefix={`altFaq_${index}`}
                items={row.faq}
                onChange={(faq) => updateAltRow(row.key, { faq })}
              />
              </IntroRowAccordion>
            );
          })}
        </IntroAccordion>

        <IntroAccordion
          title="Per-City Alternate Intros"
          count={cityAltRows.length}
          hint="Exact city overrides"
          dataLpEl="cityAlternateIntroAccordion"
        >
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addCityAltRow}
              className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              + Add Per-City Alternate Intro
            </button>
          </div>
          <p className="text-xs text-zinc-500">
            A per-city intro overrides the state/area intro for one exact city page. AI generation follows the saved
            Business Brand Voice and uses only local details supported by the supplied content. The {altIntroMinWords}-word
            threshold is an internal editing target, not a guarantee of uniqueness or indexing. FAQ questions added here
            appear only on this city page.
          </p>
          {cityAiError && <p className="text-xs text-red-600">{cityAiError}</p>}
          <input type="hidden" name="cityAltCount" value={cityAltRows.length} />

          {cityAltRows.map((row, index) => {
            const region = cityRegions.find((r) => r.id === row.regionId);
            const citySummaryParts = [region ? `${region.city ?? region.slug}, ${region.stateFull}` : "No city selected"];
            if ((row.wordCount ?? 0) > 0) citySummaryParts.push(`${row.wordCount} words`);
            return (
              <IntroRowAccordion
                key={`city-${row.key}`}
                title={`Per-City Alternate Intro ${index + 1}`}
                summary={citySummaryParts.join(" · ")}
                dataLpEl="cityAlternateIntroRow"
              >
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => generateCityAiAltIntro(row.key)}
                    disabled={!hasAltIntroSource || !region || cityAiPending}
                    className="text-xs font-medium text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    {cityAiPending ? "Generating with AI..." : "Generate unique with AI"}
                  </button>
                  <button
                    type="button"
                    onClick={() => generateCityAltIntro(row.key)}
                    disabled={!hasAltIntroSource || !region}
                    className="text-xs font-medium text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    Generate from parent content
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCityAltRow(row.key)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
                {(row.wordCount ?? 0) > 0 && (
                  <p
                    className={`text-xs ${
                      (row.wordCount ?? 0) >= altIntroMinWords ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {row.wordCount} words —{" "}
                    {(row.wordCount ?? 0) >= altIntroMinWords
                      ? "meets the internal content target."
                      : `below the ${altIntroMinWords}-word internal target; add more parent/state/city content.`}
                  </p>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm font-medium text-zinc-800">Which State?</label>
                    <select
                      value={row.state}
                      onChange={(e) => updateCityAltRow(row.key, { state: e.target.value, regionId: "" })}
                      className={inputCls}
                    >
                      <option value="" disabled>--Select State--</option>
                      {cityStateOptions.map((s) => (
                        <option key={s.state} value={s.state}>
                          {s.stateFull} ({s.state})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-800">Which City/Community?</label>
                    <select
                      name={`cityAltRegion_${index}`}
                      value={row.regionId}
                      disabled={!row.state}
                      onChange={(e) => updateCityAltRow(row.key, { regionId: e.target.value })}
                      className={inputCls}
                    >
                      <option value="" disabled>--Select City--</option>
                      {cityRegions
                        .filter((r) => r.state === row.state)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.city ?? r.slug} ({r.stateFull})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
                <RichTextarea
                  key={`city-${row.key}-${row.revision}`}
                  name={`cityAltContent_${index}`}
                  label="Per-City Alternate Intro Content"
                  value={row.content}
                  onChange={(html) => updateCityAltRow(row.key, { content: html, wordCount: countWordsFromHtml(html) })}
                  placeholder="Write city-specific intro content..."
                  hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="Per-city intro tokens" />}
                />
                <FaqEditor
                  prefix={`cityFaq_${index}`}
                  items={row.faq}
                  onChange={(faq) => updateCityAltRow(row.key, { faq })}
                />
              </IntroRowAccordion>
            );
          })}
        </IntroAccordion>

        {/* Section/Category Assignment */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">Section/Category Assignment</h2>
          <p className="text-xs text-zinc-500">
            Choose Section/Category to include this GeoCategory — selected sections will include this GeoCategory page.
          </p>
          {sections.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No unassigned sections available.{" "}
              <Link href="/admin/sections/new" className="text-blue-600 hover:underline">
                Create a Section/Category
              </Link>
              .
            </p>
          ) : (
            <div className="space-y-2">
              {sections.map((section) => (
                <label key={section.id} className="flex items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="checkbox"
                    name="sectionIds"
                    value={section.id}
                    defaultChecked={category.contentSections.some((s) => s.id === section.id)}
                    className="h-4 w-4 rounded border-zinc-300"
                  />
                  <span>{section.title}</span>
                  {section.status !== "LIVE" && (
                    <span className="text-xs text-zinc-400">({section.status.toLowerCase()})</span>
                  )}
                </label>
              ))}
            </div>
          )}
        </div>

        {/* SEO / Advanced / Schema — same editor as the Page content type */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">SEO, Advanced &amp; Schema</h2>
          <p className="text-xs text-zinc-500">
            SEO title and meta description must include a region token so every child page is unique. Meta keywords use
            the same tokens and get the region appended when missing. Canonical URL applies to the parent page only;
            region pages always self-canonicalize. JSON-LD schema does not process tokens. Robots settings apply to all
            /g/ pages of this GeoCategory.
          </p>
          <GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="SEO title & meta description tokens" />
          <SeoFields data={seoData} onChange={setSeoData} slugPreview={slug} />
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
          >
            {isPending ? "Saving..." : "SAVE GEOCATEGORY"}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={isPending}
            className="rounded-lg border border-red-200 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
          >
            Delete
          </button>
        </div>
      </form>
    </div>
  );
}
