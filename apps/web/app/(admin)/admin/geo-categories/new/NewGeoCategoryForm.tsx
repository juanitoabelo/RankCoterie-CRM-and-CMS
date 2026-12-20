"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createGeoCategory, type ActionResult } from "../actions";
import {
  generateAlternateIntroWithAi,
  generateCanonicalGeoCategoryFaqWithAi,
  generateCityAlternateIntroWithAi,
  generateGeoCategoryParentContentWithAi,
} from "../ai-actions";
import RichTextarea from "@/components/admin/RichTextarea";
import ImageUploader from "@/components/admin/ImageUploader";
import SeoFields, { DEFAULT_SEO_DATA, type SeoData } from "@/components/admin/SeoFields";
import CustomFieldsEditor from "@/components/admin/custom-fields/CustomFieldsEditor";
import GeoCategoryTokenHelp from "@/components/admin/geo-category/GeoCategoryTokenHelp";
import FaqEditor, { type GeoFaqItemInput } from "@/components/admin/geo-category/FaqEditor";
import {
  countWordsFromHtml,
  DEFAULT_ALT_INTRO_MIN_WORDS,
  generateAlternateIntro,
} from "@/lib/admin/geo-category-alt-intro";
import { slugify } from "@/lib/slugify";

const inputCls = "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm";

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

interface AltRow {
  id: number;
  state: string;
  area: string;
  content: string;
  faq: GeoFaqItemInput[];
  revision: number;
  wordCount?: number;
}

interface CityAltRow {
  id: number;
  state: string;
  regionId: string;
  content: string;
  faq: GeoFaqItemInput[];
  revision: number;
  wordCount?: number;
}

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

export default function NewGeoCategoryForm({
  sections,
  states,
  cityRegions,
  altIntroMinWords = DEFAULT_ALT_INTRO_MIN_WORDS,
  regionWidgets = [],
  users = [],
  currentUserId = "",
}: {
  sections: SectionOption[];
  states: StateOption[];
  cityRegions: CityRegionOption[];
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
  const [parentContent, setParentContent] = useState("");
  const [stateInit, setStateInit] = useState("");
  const [stateDesc, setStateDesc] = useState("");
  const [cityInit, setCityInit] = useState("");
  const [cityDesc, setCityDesc] = useState("");
  const [canonicalFaq, setCanonicalFaq] = useState<GeoFaqItemInput[]>([]);
  const [canonicalFaqAiPending, setCanonicalFaqAiPending] = useState(false);
  const [canonicalFaqAiError, setCanonicalFaqAiError] = useState<string | null>(null);
  const [altRows, setAltRows] = useState<AltRow[]>([
    { id: 0, state: "", area: "", content: "", faq: [], revision: 0, wordCount: 0 },
  ]);
  const nextRowId = useRef(1);
  const [cityAltRows, setCityAltRows] = useState<CityAltRow[]>([
    { id: 0, state: "", regionId: "", content: "", faq: [], revision: 0, wordCount: 0 },
  ]);
  const nextCityRowId = useRef(1);
  const [cityAiPending, setCityAiPending] = useState(false);
  const [cityAiError, setCityAiError] = useState<string | null>(null);
  const [categoryTitle, setCategoryTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [authorId, setAuthorId] = useState(currentUserId || "");
  const [seoData, setSeoData] = useState<SeoData>(DEFAULT_SEO_DATA);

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
    startTransition(async () => {
      const res = await createGeoCategory(formData);
      setMessage(res);
      if (res.ok) router.push("/admin/geo-categories");
    });
  }

  function addAltRow() {
    setAltRows((rows) => [
      ...rows,
      { id: nextRowId.current, state: "", area: "", content: "", faq: [], revision: 0, wordCount: 0 },
    ]);
    nextRowId.current += 1;
  }

  function removeAltRow(id: number) {
    setAltRows((rows) => rows.filter((r) => r.id !== id));
  }

  function updateAltRow(id: number, patch: Partial<AltRow>) {
    setAltRows((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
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
          categoryTitle: String((document.querySelector('input[name="title"]') as HTMLInputElement | null)?.value ?? "").trim(),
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

  function generateAltIntro(id: number) {
    const row = altRows.find((r) => r.id === id);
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
    updateAltRow(id, {
      content: result.html,
      wordCount: result.wordCount,
      revision: row.revision + 1,
    });
  }

  function generateAiAltIntro(id: number) {
    const row = altRows.find((r) => r.id === id);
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
        updateAltRow(id, {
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
      { id: nextCityRowId.current, state: "", regionId: "", content: "", faq: [], revision: 0, wordCount: 0 },
    ]);
    nextCityRowId.current += 1;
  }

  function removeCityAltRow(id: number) {
    setCityAltRows((rows) => rows.filter((r) => r.id !== id));
  }

  function updateCityAltRow(id: number, patch: Partial<CityAltRow>) {
    setCityAltRows((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function generateCityAltIntro(id: number) {
    const row = cityAltRows.find((r) => r.id === id);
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
    updateCityAltRow(id, {
      content: result.html,
      wordCount: result.wordCount,
      revision: row.revision + 1,
    });
  }

  function generateCityAiAltIntro(id: number) {
    const row = cityAltRows.find((r) => r.id === id);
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
        updateCityAltRow(id, {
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
        <span className="text-zinc-700">Add New</span>
      </p>
      <h1 className="mt-1 text-2xl font-semibold text-zinc-900">Add New GeoCategory</h1>

      <form action={onSubmit} className="mt-8 space-y-8">
        <CustomFieldsEditor contentType="geo-category" />
        {message && (
          <p className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-600"}`}>
            {message.ok ? "Created." : message.error}
          </p>
        )}

        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <label className="block text-sm font-medium text-zinc-800">
            New GeoCategory Title/URL <span className="text-xs text-zinc-400">(use dashes between words)</span>
          </label>
          <input
            name="title"
            required
            placeholder="e.g. Therapeutic Services for Young Adults"
            value={categoryTitle}
            onChange={(event) => {
              setCategoryTitle(event.target.value);
              if (!slugTouched) setSlug(slugify(event.target.value));
            }}
            className={inputCls}
          />
          <label className="mt-3 block text-sm font-medium text-zinc-800">
            Slug <span className="text-xs text-zinc-400">(lowercase, hyphens)</span>
          </label>
          <input
            name="slug"
            required
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            placeholder="e.g. therapeutic-services-for-young-adults"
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
            The title is the required starting point; generation can happen before you save the GeoCategory. AI also
            checks existing GeoCategory pages, uses your Business Brand Voice, and may use relevant tracked competitor
            ranking keywords as topic signals.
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
            placeholder="Write parent page content..."
            value={parentContent}
            onChange={setParentContent}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="Parent page tokens" />}
          />
          <ImageUploader
            name="parentImageAssetId"
            label="Parent Image"
            hint="Suggested size: 1600 × 900 px (16:9)"
          />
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

        {/* State Page */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">GeoCategory State Page</h2>
          <RichTextarea
            name="stateInit"
            label="State Page Content (Intro)"
            placeholder="Write state intro content..."
            value={stateInit}
            onChange={setStateInit}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="State intro tokens" />}
          />
          <RichTextarea
            name="stateDesc"
            label="State Page Content (Static)"
            placeholder="Write state static content..."
            value={stateDesc}
            onChange={setStateDesc}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="State static content tokens" />}
          />
          <ImageUploader
            name="stateImageAssetId"
            label="State Image"
            hint="Suggested size: 1600 × 900 px (16:9)"
          />
        </div>

        {/* City Page */}
        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900">GeoCategory City Page</h2>
          <RichTextarea
            name="cityInit"
            label="City Page Content (Intro)"
            placeholder="Write city intro content..."
            value={cityInit}
            onChange={setCityInit}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="City intro tokens" />}
          />
          <RichTextarea
            name="cityDesc"
            label="City Page Content (Static)"
            placeholder="Write city static content..."
            value={cityDesc}
            onChange={setCityDesc}
            hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="City static content tokens" />}
          />
          <ImageUploader
            name="cityImageAssetId"
            label="City Image"
            hint="Suggested size: 1600 × 900 px (16:9)"
          />
        </div>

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
                key={row.id}
                title={`Alternate Intro ${index + 1}`}
                summary={summaryParts.join(" · ")}
                dataLpEl="stateAlternateIntroRow"
              >
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => generateAiAltIntro(row.id)}
                    disabled={!hasAltIntroSource || !row.area || aiPending}
                    className="text-xs font-medium text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    {aiPending ? "Generating with AI..." : "Generate unique with AI"}
                  </button>
                  <button
                    type="button"
                    onClick={() => generateAltIntro(row.id)}
                    disabled={!hasAltIntroSource || !row.area}
                    className="text-xs font-medium text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    Generate from parent content
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAltRow(row.id)}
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
                    onChange={(e) => updateAltRow(row.id, { state: e.target.value })}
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
                    onChange={(e) => updateAltRow(row.id, { area: e.target.value })}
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
                key={`${row.id}-${row.revision}`}
                name={`altContent_${index}`}
                label="Alternate Intro Content"
                placeholder="Write alternate intro content..."
                value={row.content}
                onChange={(html) => updateAltRow(row.id, { content: html, wordCount: countWordsFromHtml(html) })}
                hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="Alternate intro tokens" />}
              />
              <FaqEditor
                prefix={`altFaq_${index}`}
                items={row.faq}
                onChange={(faq) => updateAltRow(row.id, { faq })}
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
                key={`city-${row.id}`}
                title={`Per-City Alternate Intro ${index + 1}`}
                summary={citySummaryParts.join(" · ")}
                dataLpEl="cityAlternateIntroRow"
              >
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => generateCityAiAltIntro(row.id)}
                    disabled={!hasAltIntroSource || !region || cityAiPending}
                    className="text-xs font-medium text-emerald-700 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    {cityAiPending ? "Generating with AI..." : "Generate unique with AI"}
                  </button>
                  <button
                    type="button"
                    onClick={() => generateCityAltIntro(row.id)}
                    disabled={!hasAltIntroSource || !region}
                    className="text-xs font-medium text-blue-600 hover:underline disabled:cursor-not-allowed disabled:text-zinc-400"
                  >
                    Generate from parent content
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCityAltRow(row.id)}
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
                      onChange={(e) => updateCityAltRow(row.id, { state: e.target.value, regionId: "" })}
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
                      onChange={(e) => updateCityAltRow(row.id, { regionId: e.target.value })}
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
                  key={`city-${row.id}-${row.revision}`}
                  name={`cityAltContent_${index}`}
                  label="Per-City Alternate Intro Content"
                  placeholder="Write city-specific intro content..."
                  value={row.content}
                  onChange={(html) => updateCityAltRow(row.id, { content: html, wordCount: countWordsFromHtml(html) })}
                  hint={<GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="Per-city intro tokens" />}
                />
                <FaqEditor
                  prefix={`cityFaq_${index}`}
                  items={row.faq}
                  onChange={(faq) => updateCityAltRow(row.id, { faq })}
                />
              </IntroRowAccordion>
            );
          })}
        </IntroAccordion>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-medium text-zinc-900">Section/Category Assignment</h2>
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
                  <input type="checkbox" name="sectionIds" value={section.id} className="h-4 w-4 rounded border-zinc-300" />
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
          <h2 className="text-sm font-medium text-zinc-900">SEO, Advanced &amp; Schema</h2>
          <p className="text-xs text-zinc-500">
            SEO title and meta description must include a region token so every child page is unique. Meta keywords use
            the same tokens and get the region appended when missing. Canonical URL applies to the parent page only;
            region pages always self-canonicalize. JSON-LD schema does not process tokens. Robots settings apply to all
            /g/ pages of this GeoCategory.
          </p>
          <GeoCategoryTokenHelp regionWidgets={regionWidgets} summary="SEO title & meta description tokens" />
          <SeoFields data={seoData} onChange={setSeoData} slugPreview={slug} />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
        >
          {isPending ? "Saving..." : "SAVE NEW GEOCATEGORY"}
        </button>
      </form>
    </div>
  );
}
