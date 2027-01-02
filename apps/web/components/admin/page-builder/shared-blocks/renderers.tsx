"use client";

/**
 * Shared content-block renderers.
 *
 * Every new "shared" block type (pricing, stats, gallery, …) is rendered here
 * exactly once. The page builder, blog, geo, listing, product, header/footer and
 * page-layout renderers all delegate to `SHARED_RENDERERS` via `renderSharedBlock`,
 * so a block only ever needs one implementation.
 */
import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import type {
  Block,
  StyleBreakpoints,
  LatestContentSliderBlock,
  LatestContentListBlock,
  CompanyWidgetInfoBlock,
  PricingBlock,
  LeadFormBlock,
  CustomAdvanceFormBlock,
  BlogCategoriesBlock,
  StatsBlock,
  LogosBlock,
  TabsBlock,
  SearchHeroBlock,
  ListingCategoriesBlock,
  FeaturedListingsBlock,
  MapListingsBlock,
  TocBlock,
  RelatedPostsBlock,
  AuthorBioBlock,
  ShareButtonsBlock,
  PostMetaBlock,
  NewsletterBlock,
  ProductCategoriesBlock,
  ProductSpotlightBlock,
  AnnouncementBlock,
  BreadcrumbsBlock,
  SocialLinksBlock,
  CountdownBlock,
  GalleryBlock,
  StepsBlock,
  ShapeDividerBlock,
  ReviewsBlock,
  RelatedListingsBlock,
  BusinessInfoBlock,
  FacetBarBlock,
  ComparisonTableBlock,
  TeamBlock,
  StorefrontUtilitiesBlock,
} from "@/lib/page-builder/types";
import StorefrontUtilities from "@/components/storefront/StorefrontUtilities";
import { renderLocalizedContent, type RegionContext } from "@/lib/localization/render";
import { parseCustomFieldCss, type CustomFormField } from "@/modules/custom-forms/types";
import { uploadSizeError } from "@/lib/upload-limits";
import { renderStyleGuide, styleScopeClass } from "@/lib/page-builder/style";
import { elementStylesNode, renderElementStyles, type ElementStyles } from "@/lib/page-builder/element-style";
import { getSectionPaddingStyle } from "../renderHelpers";
import { BlockAdvancedFrame } from "../advanced-ui";
import BlockRenderer from "../BlockRenderer";

interface RenderProps {
  block: Block;
  ctx: RegionContext;
}

/* ── Shared shell: advanced frame + per-breakpoint style scope + padding ───── */

function Leaf({
  block,
  children,
  padded = true,
  className,
}: {
  block: Block;
  children: React.ReactNode;
  padded?: boolean;
  className?: string;
}) {
  const props = block.props as {
    style?: StyleBreakpoints;
    elementStyles?: ElementStyles;
    padding?: Record<string, number | string>;
  };
  const css = renderStyleGuide(block.id, props.style);
  const elementCss = renderElementStyles(block.id, props.elementStyles);
  const padding = padded ? getSectionPaddingStyle(props.padding as never) : undefined;

  const inner = (
    <section
      className={`px-4 sm:px-6 ${padded ? "py-8" : ""} ${className ?? ""}`.trim()}
      style={padding}
      data-shared-block={block.type}
    >
      {children}
    </section>
  );

  const wrapped =
    !css && !elementCss ? (
      inner
    ) : (
      <>
        {css ? <style>{css}</style> : null}
        {elementStylesNode(block.id, props.elementStyles)}
        <div className={styleScopeClass(block.id)}>{inner}</div>
      </>
    );

  return <BlockAdvancedFrame block={block}>{wrapped}</BlockAdvancedFrame>;
}

function Heading({ text, ctx, center }: { text: string; ctx: RegionContext; center?: boolean }) {
  if (!text) return null;
  return (
    <h2
      className={`text-3xl font-bold tracking-tight sm:text-4xl ${center ? "text-center" : ""}`}
      data-lp-el="heading"
    >
      {renderLocalizedContent(text, ctx)}
    </h2>
  );
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

function cols(count: number): string {
  switch (count) {
    case 2:
      return "sm:grid-cols-2";
    case 4:
      return "sm:grid-cols-2 lg:grid-cols-4";
    case 5:
      return "sm:grid-cols-3 lg:grid-cols-5";
    case 6:
      return "sm:grid-cols-3 lg:grid-cols-6";
    case 1:
      return "sm:grid-cols-1";
    default:
      return "sm:grid-cols-2 lg:grid-cols-3";
  }
}

/** Public helper so template renderers can mount a shared block directly. */
export function renderSharedBlock(block: Block, ctx: RegionContext = {}): React.ReactNode {
  const Renderer = SHARED_RENDERERS[block.type];
  if (!Renderer) return null;
  return <Renderer block={block} ctx={ctx} />;
}

/* ── Pricing ───────────────────────────────────────────────────────────────── */

function PricingView({ block, ctx }: { block: PricingBlock; ctx: RegionContext }) {
  const p = block.props;
  const plans = (p.plans ?? []).slice(0, p.columns || 3);
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl text-center">
        <Heading text={p.heading} ctx={ctx} center />
        {p.subheading ? (
          <p className="mx-auto mt-3 max-w-2xl text-sm text-zinc-600" data-lp-el="subheading">
            {renderLocalizedContent(p.subheading, ctx)}
          </p>
        ) : null}
        <div className={`mt-8 grid grid-cols-1 gap-6 ${cols(p.columns)}`}>
          {plans.map((plan) => {
            const features = (plan.features ?? "")
              .split("\n")
              .map((f) => f.trim())
              .filter(Boolean);
            return (
              <div
                key={plan.id}
                className={`flex flex-col rounded-xl border p-6 text-left ${
                  plan.featured ? "border-zinc-900 shadow-lg" : "border-zinc-200"
                }`}
                data-lp-el="item"
              >
                {plan.featured ? (
                  <span className="mb-2 self-start rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Popular
                  </span>
                ) : null}
                <h3 className="text-lg font-semibold text-zinc-900">{plan.name}</h3>
                {plan.description ? <p className="mt-2 text-sm text-zinc-600">{plan.description}</p> : null}
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-zinc-900">
                    {p.currency}
                    {plan.price}
                  </span>
                  <span className="text-sm text-zinc-500">{p.period}</span>
                </div>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-zinc-600">
                  {features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-0.5 text-zinc-900">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                {plan.ctaText ? (
                  <a
                    href={plan.ctaUrl || "#"}
                    className={`mt-6 inline-block rounded-lg px-4 py-2 text-center text-sm font-medium ${
                      plan.featured
                        ? "bg-zinc-900 text-white hover:bg-zinc-700"
                        : "border border-zinc-300 text-zinc-900 hover:bg-zinc-50"
                    }`}
                    data-lp-el="button"
                  >
                    {renderLocalizedContent(plan.ctaText, ctx)}
                  </a>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Lead / contact form ───────────────────────────────────────────────────── */

function LeadFormView({ block, ctx }: { block: LeadFormBlock; ctx: RegionContext }) {
  const p = block.props;
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-xl">
        <Heading text={p.heading} ctx={ctx} />
        {p.subheading ? (
          <p className="mt-3 text-sm text-zinc-600" data-lp-el="subheading">
            {renderLocalizedContent(p.subheading, ctx)}
          </p>
        ) : null}
        <form action="/api/leads" method="post" className="mt-6 space-y-4" data-lp-el="form" data-recaptcha>
          <input type="hidden" name="source" value="contact" />
          <input type="hidden" name="redirectTo" value="/" />
          <input type="text" name="name" required placeholder="Your name" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          <input type="email" name="email" required placeholder="Email address" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          {p.showPhone ? (
            <input type="tel" name="phone" placeholder="Phone (optional)" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          ) : null}
          {p.showCompany ? (
            <input type="text" name="subject" placeholder="Company (optional)" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          ) : null}
          {p.showMessage ? (
            <textarea name="message" required rows={4} placeholder="How can we help?" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          ) : null}
          <button type="submit" className="btn w-full rounded-lg px-4 py-2.5 text-sm font-semibold" data-lp-el="button">
            {renderLocalizedContent(p.submitLabel, ctx) || "Send"}
          </button>
        </form>
      </div>
    </Leaf>
  );
}

function CustomAdvanceFormView({ block, ctx }: { block: CustomAdvanceFormBlock; ctx: RegionContext }) {
  const p = block.props;
  const [form, setForm] = useState<{ id: string; name: string; fields: CustomFormField[] } | null>(null);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!p.formId) return;
    const controller = new AbortController();
    fetch(`/api/custom-advance-form/${encodeURIComponent(p.formId)}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "This form is unavailable.");
        setForm(data);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setForm(null);
          setLoadError(error instanceof Error ? error.message : "Could not load this form.");
        }
      });
    return () => controller.abort();
  }, [p.formId]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setPending(true);
    setSubmitError("");
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    const values: Record<string, string | boolean> = {};
    const fileFields = form.fields.filter((field) => field.type === "file");
    for (const field of form.fields) {
      if (field.type === "file") {
        values[field.key] = "";
        continue;
      }
      const value = formData.get(field.key);
      values[field.key] = field.type === "checkbox" ? value === "on" : typeof value === "string" ? value : "";
    }
    try {
      let response: Response;
      const uploadValues = new FormData();
      let uploadError = "";
      if (fileFields.length) {
        uploadValues.set("values", JSON.stringify(values));
        uploadValues.set("website", String(formData.get("website") ?? ""));
        for (const field of fileFields) {
          const entry = formData.get(field.key);
          if (entry instanceof File && entry.size > 0) {
            const sizeError = uploadSizeError(entry.size);
            if (sizeError) {
              uploadError = `${field.label}: ${sizeError}`;
              break;
            }
            uploadValues.set(field.key, entry);
          }
        }
      }
      if (uploadError) {
        setSubmitError(uploadError);
        return;
      }
      if (fileFields.length) {
        response = await fetch(`/api/custom-advance-form/${encodeURIComponent(p.formId)}`, {
          method: "POST",
          body: uploadValues,
        });
      } else {
        response = await fetch(`/api/custom-advance-form/${encodeURIComponent(p.formId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ values, website: formData.get("website") ?? "" }),
        });
      }
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not submit the form.");
      formElement.reset();
      setSubmitted(true);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not submit the form. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-xl">
        <Heading text={p.heading} ctx={ctx} />
        {!p.formId ? <p className="mt-3 text-sm text-amber-700">Select a published form in the block settings.</p>
          : loadError ? <p role="alert" className="mt-3 text-sm text-red-700">{loadError}</p>
            : !form || form.id !== p.formId ? <p className="mt-3 text-sm text-zinc-500">Loading form…</p>
              : submitted ? <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">{p.successMessage || "Thanks! Your response has been submitted."}</p>
              : <form onSubmit={submit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2" data-lp-el="form">
                  <label aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden" tabIndex={-1}>
                    Website<input name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                {form.fields.map((field) => {
                  const customStyle = parseCustomFieldCss(field.customCss);
                  return (
                    <label key={field.key} className={`block text-sm font-medium text-zinc-700 ${field.width === "full" ? "sm:col-span-2" : ""}`}>
                      <span>{field.label}{field.required ? <span aria-hidden="true"> *</span> : null}</span>
                      {field.type === "textarea"
                        ? <textarea name={field.key} required={field.required} rows={4} placeholder={field.placeholder} style={customStyle} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
                        : field.type === "select"
                          ? <select name={field.key} required={field.required} style={customStyle} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"><option value="">Select…</option>{(field.options ?? []).map((option) => <option key={option} value={option}>{option}</option>)}</select>
                          : field.type === "checkbox"
                            ? <input name={field.key} type="checkbox" required={field.required} style={customStyle} className="ml-2 h-4 w-4 align-middle" />
                            : field.type === "file"
                              ? <input name={field.key} type="file" required={field.required} style={customStyle} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
                              : <input name={field.key} type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"} required={field.required} placeholder={field.placeholder} style={customStyle} className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />}
                      {field.helpText && <span className="mt-1 block text-xs font-normal text-zinc-500">{field.helpText}</span>}
                    </label>
                  );
                })}
                {submitError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{submitError}</p>}
                <div className="sm:col-span-2">
                  <button disabled={pending} type="submit" className="btn rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-50" data-lp-el="button">
                  {pending ? "Submitting…" : renderLocalizedContent(p.submitLabel, ctx) || "Submit"}
                  </button>
                </div>
              </form>}
      </div>
    </Leaf>
  );
}

/* ── Blog categories ───────────────────────────────────────────────────────── */

type ContentCategoryRow = { id: string; title: string; slug: string; count: number };

const CATEGORY_SOURCE_DEFAULT_BASE: Record<string, string> = {
  articles: "/topic/",
  products: "/shop?category=",
  listings: "/g/",
  customPosts: "/custom-post/",
};

function categoryHref(basePath: string, slug: string): string {
  const encoded = encodeURIComponent(slug);
  if (basePath.includes("?")) return `${basePath}${encoded}`;
  return `${basePath}${slug}/`;
}

function BlogCategoriesView({ block, ctx }: { block: BlogCategoriesBlock; ctx: RegionContext }) {
  const p = block.props;
  const source = p.source ?? "articles";
  const postTypeId = p.postTypeId ?? "";
  const [cats, setCats] = useState<ContentCategoryRow[]>([]);
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ source });
    if (source === "customPosts" && postTypeId) params.set("postTypeId", postTypeId);
    if (source === "customPosts" && !postTypeId) {
      setCats([]);
      return;
    }
    fetch(`/api/blog-categories?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!cancelled) setCats(Array.isArray(data) ? data : []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [source, postTypeId]);
  const basePath = p.basePath || CATEGORY_SOURCE_DEFAULT_BASE[source] || "/topic/";
  const shown = cats.slice(0, p.limit || 10);
  return (
    <Leaf block={block}>
      <div className="max-w-md" data-lp-el="container">
        {p.heading ? (
          <div className="mb-2" data-lp-el="heading">
            <h2 className="text-3xl font-bold tracking-tight text-[#2c3e50] sm:text-4xl">
              {renderLocalizedContent(p.heading, ctx)}
            </h2>
            <div className="mt-4 h-px w-2/5 bg-[#2c3e50]" aria-hidden />
          </div>
        ) : null}
        {shown.length === 0 ? (
          <p className="mt-6 text-sm text-zinc-400">No categories published yet.</p>
        ) : (
          <ul className="mt-2">
            {shown.map((c) => (
              <li key={c.id} className="border-b border-zinc-200" data-lp-el="item">
                <a
                  href={categoryHref(basePath, c.slug)}
                  className="flex items-center justify-between gap-4 py-4 text-lg text-[#2c3e50] transition-colors hover:text-zinc-600"
                >
                  <span data-lp-el="chip">{renderLocalizedContent(c.title, ctx)}</span>
                  {p.showCounts !== false && c.count > 0 ? (
                    <span
                      className="inline-flex min-w-[2.75rem] items-center justify-center rounded-full bg-[#7a828a] px-2.5 py-1 text-sm font-bold text-white"
                      data-lp-el="badge"
                    >
                      {c.count}{p.countSuffix ?? "+"}
                    </span>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Leaf>
  );
}

/* ── Stats ─────────────────────────────────────────────────────────────────── */

function StatsView({ block, ctx }: { block: StatsBlock; ctx: RegionContext }) {
  const p = block.props;
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        <div className={`mt-10 grid grid-cols-2 gap-x-6 gap-y-10 ${cols(p.columns)}`}>
          {(p.items ?? []).map((item) => (
            <div key={item.id} className="text-center" data-lp-el="item">
              <div className="mx-auto mb-4 h-1 w-9 rounded-full bg-current opacity-30" />
              <div className="text-4xl font-bold tracking-tight sm:text-5xl">{item.value}</div>
              <div className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] opacity-70">
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Logo cloud ────────────────────────────────────────────────────────────── */

function LogosView({ block, ctx }: { block: LogosBlock; ctx: RegionContext }) {
  const p = block.props;
  const items = (p.items ?? []).filter((i) => i.src);
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl text-center">
        <Heading text={p.heading} ctx={ctx} center />
        <div className={`mt-10 grid grid-cols-2 items-center gap-x-10 gap-y-8 ${cols(p.columns)}`}>
          {items.length === 0 ? (
            <p className="col-span-full text-sm text-zinc-400">Add partner logos in the block settings.</p>
          ) : (
            items.map((item) => {
              const mono = p.monochrome
                ? "opacity-60 [filter:brightness(0)] transition duration-300 hover:opacity-90"
                : p.grayscale
                  ? "opacity-60 grayscale transition duration-300 hover:opacity-100 hover:grayscale-0"
                  : "opacity-90 transition duration-300 hover:opacity-100";
              const img = (
                <Image
                  key={item.id}
                  src={item.src}
                  alt={item.alt}
                  className={`mx-auto h-11 w-auto max-w-[180px] object-contain ${mono}`}
                  width={180}
                  height={60}
                  loading="lazy"
                  decoding="async"
                  sizes="(max-width: 640px) 140px, 180px"
                />
              );
              return item.url ? (
                <a key={item.id} href={item.url} data-lp-el="item">
                  {img}
                </a>
              ) : (
                <div key={item.id} data-lp-el="item">
                  {img}
                </div>
              );
            })
          )}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Tabs ──────────────────────────────────────────────────────────────────── */

function TabsView({ block, ctx }: { block: TabsBlock; ctx: RegionContext }) {
  const items = block.props.items ?? [];
  const [active, setActive] = useState(0);
  if (items.length === 0) return null;
  const current = items[Math.min(active, items.length - 1)];
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap gap-1 border-b border-zinc-200" role="tablist">
          {items.map((tab, i) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={i === active}
              onClick={() => setActive(i)}
              className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${i === active ? "border-zinc-900 text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-800"}`}
            >
              {renderLocalizedContent(tab.label, ctx)}
            </button>
          ))}
        </div>
        <div className="pt-4 text-sm text-zinc-600" data-lp-el="content">
          <div className="rte-content" dangerouslySetInnerHTML={{ __html: renderLocalizedContent(current.content, ctx) }} />
        </div>
      </div>
    </Leaf>
  );
}

/* ── Directory search hero ─────────────────────────────────────────────────── */

function SearchHeroView({ block, ctx }: { block: SearchHeroBlock; ctx: RegionContext }) {
  const p = block.props;
  return (
    <Leaf block={block} className="!py-0">
      <div className="rounded-2xl px-6 py-12 text-center" style={{ backgroundColor: p.bgColor, color: p.textColor }}>
        <h2 className="text-3xl font-bold" data-lp-el="heading">
          {renderLocalizedContent(p.heading, ctx)}
        </h2>
        {p.subheading ? (
          <p className="mx-auto mt-3 max-w-2xl text-sm opacity-90" data-lp-el="subheading">
            {renderLocalizedContent(p.subheading, ctx)}
          </p>
        ) : null}
        <form action={p.searchUrl || "/search"} method="get" className="mx-auto mt-6 flex flex-row items-center gap-4">
          {p.showCategory ? (
            <select name="category" className="rounded-lg border border-black/10 px-3 py-2 text-sm text-zinc-900">
              <option value="">All categories</option>
            </select>
          ) : null}
          <input
            type="search"
            name="q"
            placeholder={p.placeholder}
            className="min-w-0 flex-1 rounded-lg border border-black/10 px-3 py-2 text-sm text-zinc-900"
          />
          {p.showLocation ? (
            <input
              type="text"
              name="location"
              placeholder="City or state"
              className="rounded-lg border border-black/10 px-3 py-2 text-sm text-zinc-900 sm:w-40"
            />
          ) : null}
          <button type="submit" className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700" data-lp-el="button">
            {renderLocalizedContent(p.buttonLabel, ctx) || "Search"}
          </button>
        </form>
      </div>
    </Leaf>
  );
}

/* ── Category grids ────────────────────────────────────────────────────────── */

type CatRow = { id: string; title: string; slug: string; parentId?: string | null };

function CategoryGridView({
  block,
  ctx,
  basePath,
}: {
  block: ListingCategoriesBlock | ProductCategoriesBlock;
  ctx: RegionContext;
  basePath: string;
}) {
  const p = block.props;
  const [cats, setCats] = useState<CatRow[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!cancelled) setCats(Array.isArray(data) ? data : []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  const shown = cats.slice(0, p.limit || 9);
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        <div className={`mt-8 grid grid-cols-2 gap-6 ${cols(p.columns)}`}>
          {shown.length === 0 ? (
            <p className="col-span-full text-sm text-zinc-400">No categories published yet.</p>
          ) : (
            shown.map((c) => (
              <a
                key={c.id}
                href={`${basePath}${c.slug}/`}
                className="rounded-xl border border-zinc-200 px-4 py-5 text-center transition hover:border-zinc-400 hover:bg-zinc-50"
                data-lp-el="item"
              >
                <span className="block text-sm font-medium text-zinc-800" data-lp-el="chip">{renderLocalizedContent(c.title, ctx)}</span>
              </a>
            ))
          )}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Featured listings (live) ──────────────────────────────────────────────── */

type SlideItem = { id: string; title: string; subtitle: string | null; image: string | null; url: string | null };

function ListingCards({ items, ctx }: { items: SlideItem[]; ctx: RegionContext }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <a
          key={item.id}
          href={item.url || "#"}
          className="overflow-hidden rounded-xl border border-zinc-200 transition hover:border-zinc-400 hover:shadow-sm"
          data-lp-el="item"
        >
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.image} alt={item.title} className="h-40 w-full object-cover" />
          ) : (
            <div className="flex h-40 items-center justify-center bg-zinc-100 text-2xl" aria-hidden>
              📍
            </div>
          )}
          <div className="p-4">
            <div className="text-sm font-semibold text-zinc-900">{renderLocalizedContent(item.title, ctx)}</div>
            {item.subtitle ? (
              <div className="mt-1 line-clamp-3 text-xs text-zinc-500">{renderLocalizedContent(item.subtitle, ctx)}</div>
            ) : null}
          </div>
        </a>
      ))}
    </div>
  );
}

function useLiveItems(source: string, limit: number, categoryIds: string[] = []) {
  const [items, setItems] = useState<SlideItem[]>([]);
  const key = `${source}|${limit}|${categoryIds.join(",")}`;
  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({
      source,
      limit: String(limit || 6),
      categoryIds: categoryIds.join(","),
    });
    fetch(`/api/content-slider?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (!cancelled) setItems(Array.isArray(data?.items) ? data.items : []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return items;
}

function FeaturedListingsView({ block, ctx }: { block: FeaturedListingsBlock; ctx: RegionContext }) {
  const p = block.props;
  const items = useLiveItems("listings", p.limit || 6, p.categoryId ? [p.categoryId] : []);
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        <div className="mt-8">
          {items.length === 0 ? (
            <p className="text-sm text-zinc-400">No listings to feature yet.</p>
          ) : (
            <ListingCards items={items} ctx={ctx} />
          )}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Map + listings ────────────────────────────────────────────────────────── */

function MapListingsView({ block, ctx }: { block: MapListingsBlock; ctx: RegionContext }) {
  const p = block.props;
  const items = useLiveItems("listings", p.limit || 6);
  const query = encodeURIComponent(p.location || "");
  const mapSrc = `https://www.google.com/maps?q=${query}&z=${p.zoom || 11}&output=embed`;
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} />
        <div className={`mt-6 grid grid-cols-1 gap-6 ${cols(p.columns)}`}>
          <div className="overflow-hidden rounded-xl border border-zinc-200" style={{ minHeight: p.height || 420 }}>
            <iframe
              title="Map"
              src={mapSrc}
              className="h-full w-full"
              style={{ height: p.height || 420 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
          <div className="space-y-3">
            {items.length === 0 ? (
              <p className="text-sm text-zinc-400">No listings to show.</p>
            ) : (
              items.map((item) => (
                <a
                  key={item.id}
                  href={item.url || "#"}
                  className="block rounded-lg border border-zinc-200 px-4 py-3 transition hover:border-zinc-400"
                  data-lp-el="item"
                >
                  <span className="text-sm font-medium text-zinc-900">{renderLocalizedContent(item.title, ctx)}</span>
                </a>
              ))
            )}
          </div>
        </div>
      </div>
    </Leaf>
  );
}

/* ── Table of contents ─────────────────────────────────────────────────────── */

type TocEntry = { id: string; text: string; level: number };

function TocView({ block }: { block: TocBlock; ctx: RegionContext }) {
  const p = block.props;
  const [entries, setEntries] = useState<TocEntry[]>([]);
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll("h2, h3, h4")) as HTMLElement[];
    const max = p.maxDepth || 3;
    const found: TocEntry[] = [];
    nodes.forEach((node, i) => {
      const level = Number(node.tagName.slice(1));
      if (level > max) return;
      if (node.dataset.tocSkip === "true") return;
      if (!node.id) node.id = `toc-${i}-${(node.textContent ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`;
      found.push({ id: node.id, text: node.textContent ?? "", level });
    });
    setEntries(found);
  }, [p.maxDepth]);
  return (
    <Leaf block={block} padded={false} className="!px-0">
      <nav className={`rounded-xl border border-zinc-200 p-4 ${p.sticky ? "sticky top-6" : ""}`} aria-label="Table of contents">
        {p.heading ? <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">{renderLocalizedContent(p.heading, {})}</p> : null}
        {entries.length === 0 ? (
          <p className="text-xs text-zinc-400">Add headings to the page to build a table of contents.</p>
        ) : (
          <ul className="space-y-1">
            {entries.map((e) => (
              <li key={e.id} style={{ paddingLeft: (e.level - 2) * 12 }}>
                <a href={`#${e.id}`} className="text-sm text-zinc-600 hover:text-zinc-900" data-lp-el="item">
                  {e.text}
                </a>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </Leaf>
  );
}

/* ── Related posts ─────────────────────────────────────────────────────────── */

type GridItem = { id: string; title: string; excerpt?: string | null; image?: string | null; url?: string | null };

function RelatedPostsView({ block, ctx }: { block: RelatedPostsBlock; ctx: RegionContext }) {
  const p = block.props;
  const [items, setItems] = useState<GridItem[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/content-grid?source=articles&perPage=${p.limit || 3}`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (!cancelled) setItems(Array.isArray(data?.items) ? data.items : []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [p.limit]);
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} />
        <div className={`mt-6 grid grid-cols-1 gap-5 ${cols(p.columns)}`}>
          {items.length === 0 ? (
            <p className="col-span-full text-sm text-zinc-400">No related posts yet.</p>
          ) : (
            items.map((item) => (
              <a key={item.id} href={item.url || "#"} className="overflow-hidden rounded-xl border border-zinc-200 transition hover:shadow-sm" data-lp-el="item">
                {item.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image} alt={item.title} className="h-36 w-full object-cover" />
                ) : null}
                <div className="p-4">
                  <div className="text-sm font-semibold text-zinc-900">{renderLocalizedContent(item.title, ctx)}</div>
                  {item.excerpt ? <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{item.excerpt}</p> : null}
                </div>
              </a>
            ))
          )}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Author bio ────────────────────────────────────────────────────────────── */

function AuthorBioView({ block, ctx }: { block: AuthorBioBlock; ctx: RegionContext }) {
  const p = block.props;
  if (!p.name && !p.bio) return null;
  return (
    <Leaf block={block}>
      <div className="mx-auto flex max-w-3xl items-start gap-4 rounded-xl border border-zinc-200 p-5">
        {p.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.avatar} alt={p.name} className="h-14 w-14 shrink-0 rounded-full object-cover" data-lp-el="image" />
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xl" aria-hidden data-lp-el="image">
            🧑
          </div>
        )}
        <div data-lp-el="content">
          <div className="text-sm font-semibold text-zinc-900">{p.name}</div>
          {p.role ? <div className="text-xs text-zinc-500">{p.role}</div> : null}
          {p.bio ? <p className="mt-2 text-sm text-zinc-600">{renderLocalizedContent(p.bio, ctx)}</p> : null}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Share buttons ─────────────────────────────────────────────────────────── */

const SHARE_LABELS: Record<string, string> = {
  facebook: "Facebook",
  x: "X",
  twitter: "X",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  email: "Email",
  whatsapp: "WhatsApp",
};

function shareHref(network: string, url: string): string {
  const u = encodeURIComponent(url);
  switch (network) {
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${u}`;
    case "x":
    case "twitter":
      return `https://twitter.com/intent/tweet?url=${u}`;
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${u}`;
    case "pinterest":
      return `https://pinterest.com/pin/create/button/?url=${u}`;
    case "whatsapp":
      return `https://wa.me/?text=${u}`;
    case "email":
      return `mailto:?body=${u}`;
    default:
      return url || "#";
  }
}

function ShareButtonsView({ block, ctx }: { block: ShareButtonsBlock; ctx: RegionContext }) {
  const p = block.props;
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (typeof window !== "undefined") setUrl(window.location.href);
  }, []);
  const networks = p.networks ?? [];
  return (
    <Leaf block={block} padded={false} className="!px-0">
      <div className="flex flex-wrap items-center gap-2">
        {p.heading ? <span className="text-sm font-medium text-zinc-500" data-lp-el="heading">{renderLocalizedContent(p.heading, ctx)}</span> : null}
        {networks.map((n) => (
          <a
            key={n}
            href={shareHref(n, url)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
            data-lp-el="item"
          >
            {SHARE_LABELS[n] ?? n}
          </a>
        ))}
      </div>
    </Leaf>
  );
}

/* ── Post meta ─────────────────────────────────────────────────────────────── */

function PostMetaView({ block }: { block: PostMetaBlock; ctx: RegionContext }) {
  const p = block.props;
  const parts: string[] = [];
  if (p.showAuthor) parts.push("By Admin");
  if (p.showDate) parts.push("Jan 1, 2026");
  if (p.showReadTime) parts.push("5 min read");
  return (
    <Leaf block={block} padded={false} className="!px-0">
      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500" data-lp-el="content">
        {parts.map((part) => (
          <span key={part}>{part}</span>
        ))}
      </div>
    </Leaf>
  );
}

/* ── Newsletter ────────────────────────────────────────────────────────────── */

function NewsletterView({ block, ctx }: { block: NewsletterBlock; ctx: RegionContext }) {
  const p = block.props;
  const [done, setDone] = useState(false);
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-xl rounded-2xl bg-zinc-900 px-6 py-10 text-center text-white">
        <h2 className="text-2xl font-bold" data-lp-el="heading">
          {renderLocalizedContent(p.heading, ctx)}
        </h2>
        {p.subheading ? <p className="mt-3 text-sm opacity-80" data-lp-el="subheading">{renderLocalizedContent(p.subheading, ctx)}</p> : null}
        {done ? (
          <p className="mt-6 text-sm" role="status">{renderLocalizedContent(p.successMessage, ctx)}</p>
        ) : (
          <form
            className="mt-6 flex flex-row items-center gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setDone(true);
            }}
          >
            <input
              type="email"
              required
              placeholder={p.placeholder}
              className="min-w-0 flex-1 rounded-lg px-3 py-2 text-sm text-zinc-900"
            />
            <button type="submit" className="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-zinc-900 hover:bg-zinc-200" data-lp-el="button">
              {renderLocalizedContent(p.buttonLabel, ctx) || "Subscribe"}
            </button>
          </form>
        )}
      </div>
    </Leaf>
  );
}

/* ── Product spotlight ─────────────────────────────────────────────────────── */

type ProductItem = {
  id: string;
  name?: string;
  title?: string;
  slug?: string;
  excerpt?: string | null;
  price?: number;
  imageAssetId?: string | null;
  image?: string | null;
};

function ProductSpotlightView({ block, ctx }: { block: ProductSpotlightBlock; ctx: RegionContext }) {
  const p = block.props;
  const [product, setProduct] = useState<ProductItem | null>(null);
  useEffect(() => {
    if (!p.productId) {
      setProduct(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/products?ids=${encodeURIComponent(p.productId)}`)
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data) => {
        if (!cancelled) setProduct(Array.isArray(data?.items) ? (data.items[0] ?? null) : null);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [p.productId]);
  const name = product?.name ?? product?.title ?? "";
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-4xl">
        <Heading text={p.heading} ctx={ctx} />
        <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
          {product?.imageAssetId ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/assets/${product.imageAssetId}/`} alt={name} className="w-full rounded-xl object-cover" data-lp-el="image" />
          ) : (
            <div className="flex h-56 items-center justify-center rounded-xl bg-zinc-100 text-3xl" aria-hidden data-lp-el="image">
              🛒
            </div>
          )}
          <div>
            <h3 className="text-xl font-semibold text-zinc-900" data-lp-el="title">{name || "Select a product"}</h3>
            {product?.excerpt ? <p className="mt-2 text-sm text-zinc-600">{product.excerpt}</p> : null}
            {typeof product?.price === "number" ? <div className="mt-3 text-lg font-bold text-zinc-900">${product.price}</div> : null}
            <a href={product?.slug ? `/${product.slug}` : "#"} className="mt-4 inline-block rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white hover:bg-zinc-700" data-lp-el="button">
              {renderLocalizedContent(p.buttonLabel, ctx) || "View product"}
            </a>
          </div>
        </div>
      </div>
    </Leaf>
  );
}

/* ── Announcement bar ──────────────────────────────────────────────────────── */

function AnnouncementView({ block, ctx }: { block: AnnouncementBlock; ctx: RegionContext }) {
  const p = block.props;
  const content = (
    <span className="inline-flex items-center gap-3">
      <span>{renderLocalizedContent(p.text, ctx)}</span>
      {p.linkText ? (
        <a href={p.linkUrl || "#"} className="underline" data-lp-el="button">
          {renderLocalizedContent(p.linkText, ctx)}
        </a>
      ) : null}
    </span>
  );
  return (
    <Leaf block={block} padded={false} className="!px-0">
      <div className="px-4 py-2 text-center text-sm" style={{ backgroundColor: p.bgColor, color: p.textColor }} data-lp-el="content">
        {p.marquee ? (
          <div className="overflow-hidden whitespace-nowrap">
            <span className="inline-block animate-[marquee_18s_linear_infinite]">{content}</span>
          </div>
        ) : (
          content
        )}
      </div>
    </Leaf>
  );
}

/* ── Breadcrumbs ───────────────────────────────────────────────────────────── */

function BreadcrumbsView({ block }: { block: BreadcrumbsBlock; ctx: RegionContext }) {
  const p = block.props;
  const [crumbs, setCrumbs] = useState<Array<{ label: string; href: string }>>([]);
  useEffect(() => {
    const segs = window.location.pathname.split("/").filter(Boolean);
    const list: Array<{ label: string; href: string }> = [];
    let href = "";
    segs.forEach((seg) => {
      href += `/${seg}`;
      list.push({ label: seg.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()), href });
    });
    setCrumbs(list);
  }, []);
  return (
    <Leaf block={block} padded={false} className="!px-0">
      <nav className="text-xs text-zinc-500" aria-label="Breadcrumb" data-lp-el="content">
        {p.showHome ? (
          <a href="/" className="hover:text-zinc-800">
            Home
          </a>
        ) : null}
        {crumbs.map((c) => (
          <span key={c.href}>
            <span className="mx-1.5">{p.separator || "/"}</span>
            <a href={c.href} className="hover:text-zinc-800">
              {c.label}
            </a>
          </span>
        ))}
      </nav>
    </Leaf>
  );
}

/* ── Social links ──────────────────────────────────────────────────────────── */

const SOCIAL_GLYPHS: Record<string, string> = {
  facebook: "f",
  x: "𝕏",
  twitter: "𝕏",
  instagram: "◎",
  linkedin: "in",
  youtube: "▶",
  tiktok: "♪",
  pinterest: "P",
};

function SocialLinksView({ block, ctx }: { block: SocialLinksBlock; ctx: RegionContext }) {
  const p = block.props;
  const size = p.size === "sm" ? "h-7 w-7 text-xs" : p.size === "lg" ? "h-11 w-11 text-base" : "h-9 w-9 text-sm";
  return (
    <Leaf block={block} padded={false} className="!px-0">
      <div className="flex items-center gap-2">
        {p.heading ? <span className="text-sm font-medium text-zinc-500" data-lp-el="heading">{renderLocalizedContent(p.heading, ctx)}</span> : null}
        {(p.items ?? []).map((item) => (
          <a
            key={item.id}
            href={item.url || "#"}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={item.network}
            className={`flex items-center justify-center rounded-full border border-zinc-300 text-zinc-700 hover:bg-zinc-50 ${size}`}
            data-lp-el="item"
          >
            {SOCIAL_GLYPHS[item.network] ?? item.network[0]?.toUpperCase() ?? "•"}
          </a>
        ))}
      </div>
    </Leaf>
  );
}

/* ── Countdown ─────────────────────────────────────────────────────────────── */

function useCountdown(target: string) {
  const targetMs = useMemo(() => {
    const t = Date.parse(target);
    return Number.isNaN(t) ? 0 : t;
  }, [target]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetMs) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [targetMs]);
  const diff = targetMs ? Math.max(0, targetMs - now) : 0;
  return {
    expired: targetMs > 0 && diff === 0,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1000),
  };
}

function CountdownView({ block, ctx }: { block: CountdownBlock; ctx: RegionContext }) {
  const p = block.props;
  const c = useCountdown(p.targetDate);
  const cells = [
    { label: "Days", value: c.days },
    { label: "Hours", value: c.hours },
    { label: "Minutes", value: c.minutes },
    { label: "Seconds", value: c.seconds },
  ];
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-3xl text-center">
        <Heading text={p.heading} ctx={ctx} center />
        {c.expired ? (
          <p className="mt-6 text-sm text-zinc-500">{renderLocalizedContent(p.expiredText, ctx)}</p>
        ) : (
          <div className="mt-6 flex justify-center gap-3">
            {cells.map((cell) => (
              <div key={cell.label} className="min-w-16 rounded-xl border border-zinc-200 px-4 py-3" data-lp-el="item">
                <div className="text-2xl font-bold text-zinc-900">{String(cell.value).padStart(2, "0")}</div>
                <div className="text-[11px] uppercase tracking-wide text-zinc-500">{cell.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Leaf>
  );
}

/* ── Gallery ───────────────────────────────────────────────────────────────── */

function GalleryView({ block }: { block: GalleryBlock }) {
  const p = block.props;
  const images = (p.images ?? []).filter((i) => i.src);
  return (
    <Leaf block={block}>
      <div className={`mx-auto max-w-6xl ${p.masonry ? "columns-2 gap-4 sm:columns-3" : ""}`}>
        {images.length === 0 ? (
          <p className="text-sm text-zinc-400">Add images in the block settings.</p>
        ) : p.masonry ? (
          images.map((img) => (
            <figure key={img.id} className="mb-4 break-inside-avoid" data-lp-el="item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.src} alt={img.alt} className="w-full rounded-xl" />
              {img.caption ? <figcaption className="mt-2 text-sm text-zinc-600">{img.caption}</figcaption> : null}
            </figure>
          ))
        ) : (
          <div className={`grid grid-cols-2 gap-4 ${cols(p.columns)}`}>
            {images.map((img) => (
              <figure key={img.id} data-lp-el="item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img.src} alt={img.alt} className="aspect-square w-full rounded-xl object-cover" />
                {img.caption ? <figcaption className="mt-2 text-sm text-zinc-600">{img.caption}</figcaption> : null}
              </figure>
            ))}
          </div>
        )}
      </div>
    </Leaf>
  );
}

/* ── Steps / timeline ──────────────────────────────────────────────────────── */

function StepsView({ block, ctx }: { block: StepsBlock; ctx: RegionContext }) {
  const p = block.props;
  const items = p.items ?? [];
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {items.map((item, i) => (
            <li key={item.id} className="relative flex flex-col">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white shadow-sm"
                  data-lp-el="badge"
                >
                  <span className="text-[15px] font-semibold tracking-wide" data-lp-el="number">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </span>
                {i < items.length - 1 ? (
                  <span className="hidden h-px flex-1 bg-zinc-300 lg:block" data-lp-el="connector" />
                ) : null}
              </div>
              <div className="mt-5 flex-1 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm" data-lp-el="item">
                <h3 className="text-base font-semibold text-zinc-900" data-lp-el="title">
                  {renderLocalizedContent(item.title, ctx)}
                </h3>
                {item.description ? (
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600" data-lp-el="description">
                    {renderLocalizedContent(item.description, ctx)}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Leaf>
  );
}

/* ── Decorative divider ────────────────────────────────────────────────────── */

const SHAPE_PATHS: Record<string, string> = {
  wave: "M0,32 C240,64 480,0 720,24 C960,48 1200,80 1440,40 L1440,120 L0,120 Z",
  tilt: "M0,120 L1440,0 L1440,120 Z",
  curve: "M0,120 C360,0 1080,0 1440,120 Z",
  triangle: "M720,0 L1440,120 L0,120 Z",
  zigzag: "M0,120 L180,40 L360,120 L540,40 L720,120 L900,40 L1080,120 L1260,40 L1440,120 Z",
};

function ShapeDividerView({ block }: { block: ShapeDividerBlock }) {
  const p = block.props;
  const path = SHAPE_PATHS[p.shape] ?? SHAPE_PATHS.wave;
  return (
    <Leaf block={block} padded={false} className="!px-0">
      <div style={{ lineHeight: 0 }}>
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          style={{ width: "100%", height: p.height || 80, transform: p.flip ? "scaleY(-1)" : undefined }}
          aria-hidden
          data-lp-el="content"
        >
          <path d={path} fill={p.color} />
        </svg>
      </div>
    </Leaf>
  );
}

/* ── Reviews / rating summary ──────────────────────────────────────────────── */

function StarRow({ value, className }: { value: number; className?: string }) {
  const rounded = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <span className={`inline-flex items-center gap-0.5 ${className ?? ""}`} aria-label={`${value.toFixed(1)} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className={i < rounded ? "text-amber-400" : "text-zinc-300"}>
          ★
        </span>
      ))}
    </span>
  );
}

function ReviewsView({ block, ctx }: { block: ReviewsBlock; ctx: RegionContext }) {
  const p = block.props;
  const items = p.items ?? [];
  const avg = items.length ? items.reduce((s, it) => s + (Number(it.rating) || 0), 0) / items.length : 0;
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        {p.subheading ? (
          <p className="mt-3 text-center text-zinc-600" data-lp-el="subheading">
            {renderLocalizedContent(p.subheading, ctx)}
          </p>
        ) : null}
        {p.showSummary && items.length > 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center gap-1 rounded-xl bg-zinc-50 py-4" data-lp-el="summary">
            <div className="text-4xl font-bold text-zinc-900">{avg.toFixed(1)}</div>
            <StarRow value={avg} className="text-lg" />
            <div className="text-sm text-zinc-500">Based on {items.length} review{items.length === 1 ? "" : "s"}</div>
          </div>
        ) : null}
        <div className={`mt-8 grid grid-cols-1 gap-6 ${cols(p.columns ?? 3)}`}>
          {items.map((item) => (
            <figure key={item.id} className="rounded-2xl border border-zinc-200 bg-white p-6" data-lp-el="item">
              <StarRow value={Number(item.rating) || 0} />
              <blockquote className="mt-3 text-sm leading-relaxed text-zinc-700" data-lp-el="quote">
                {renderLocalizedContent(item.text, ctx)}
              </blockquote>
              <figcaption className="mt-4 flex items-center gap-3">
                {item.avatar ? (
                  <img src={item.avatar} alt={item.author} className="h-9 w-9 rounded-full object-cover" />
                ) : null}
                <span className="text-sm font-medium text-zinc-900">{item.author}</span>
                {item.date ? <span className="ml-auto text-xs text-zinc-400">{item.date}</span> : null}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Related / nearby listings ─────────────────────────────────────────────── */

function RelatedListingsView({ block, ctx }: { block: RelatedListingsBlock; ctx: RegionContext }) {
  const p = block.props;
  const items = p.items ?? [];
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        {p.subheading ? (
          <p className="mt-3 text-center text-zinc-600" data-lp-el="subheading">
            {renderLocalizedContent(p.subheading, ctx)}
          </p>
        ) : null}
        <div className={`mt-8 grid grid-cols-1 gap-6 ${cols(p.columns ?? 3)}`}>
          {items.map((item) => (
            <a
              key={item.id}
              href={item.url || "#"}
              className="group block overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-shadow hover:shadow-md"
              data-lp-el="item"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100">
                {item.image ? (
                  <img src={item.image} alt={item.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                ) : null}
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-zinc-900" data-lp-el="title">
                    {renderLocalizedContent(item.title, ctx)}
                  </h3>
                  {Number(item.rating) > 0 ? (
                    <span className="inline-flex items-center gap-1 text-sm text-amber-500">
                      ★ <span className="text-zinc-500">{Number(item.rating).toFixed(1)}</span>
                    </span>
                  ) : null}
                </div>
                {item.location ? <p className="mt-1 text-sm text-zinc-500">{item.location}</p> : null}
              </div>
            </a>
          ))}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Business info / contact card ──────────────────────────────────────────── */

function BusinessInfoView({ block, ctx }: { block: BusinessInfoBlock; ctx: RegionContext }) {
  const p = block.props;
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-5xl">
        <Heading text={p.heading} ctx={ctx} center />
        <div className="mt-8 grid grid-cols-1 gap-8 rounded-2xl border border-zinc-200 bg-white p-6 sm:grid-cols-2" data-lp-el="card">
          <div>
            {p.image ? (
              <img src={p.image} alt={p.name} className="mb-4 h-40 w-full rounded-xl object-cover" data-lp-el="image" />
            ) : null}
            <h3 className="text-xl font-bold text-zinc-900" data-lp-el="name">
              {renderLocalizedContent(p.name, ctx)}
            </h3>
            {p.tagline ? <p className="mt-1 text-sm text-zinc-500">{renderLocalizedContent(p.tagline, ctx)}</p> : null}
            {p.hours && p.hours.length > 0 ? (
              <dl className="mt-4 space-y-1" data-lp-el="hours">
                {p.hours.map((h) => (
                  <div key={h.id} className="flex justify-between text-sm">
                    <dt className="text-zinc-500">{h.day}</dt>
                    <dd className="font-medium text-zinc-800">{h.time}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
          <ul className="space-y-3 text-sm" data-lp-el="details">
            {p.address ? (
              <li className="flex gap-2 text-zinc-700">
                <span aria-hidden>📍</span>
                <span>{p.address}</span>
              </li>
            ) : null}
            {p.phone ? (
              <li className="flex gap-2">
                <span aria-hidden>📞</span>
                <a href={`tel:${p.phone}`} className="text-zinc-700 hover:underline">
                  {p.phone}
                </a>
              </li>
            ) : null}
            {p.email ? (
              <li className="flex gap-2">
                <span aria-hidden>✉️</span>
                <a href={`mailto:${p.email}`} className="text-zinc-700 hover:underline">
                  {p.email}
                </a>
              </li>
            ) : null}
            {p.website ? (
              <li className="flex gap-2">
                <span aria-hidden>🌐</span>
                <a href={p.website} className="text-zinc-700 hover:underline">
                  {p.website.replace(/^https?:\/\//, "")}
                </a>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </Leaf>
  );
}

/* ── Filters / facet bar ───────────────────────────────────────────────────── */

function FacetBarView({ block, ctx }: { block: FacetBarBlock; ctx: RegionContext }) {
  const p = block.props;
  const groups = p.groups ?? [];
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} />
        <div
          className={`mt-4 flex flex-wrap items-end gap-4 rounded-2xl border border-zinc-200 bg-white p-4 ${p.sticky ? "sticky top-2 z-10" : ""}`}
          data-lp-el="bar"
        >
          {groups.map((g) => (
            <label key={g.id} className="flex min-w-[10rem] flex-1 flex-col gap-1" data-lp-el="group">
              <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{g.label}</span>
              <select className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-800" defaultValue="">
                {(g.options ?? []).map((opt, i) => (
                  <option key={`${g.id}-${i}`} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Comparison table ──────────────────────────────────────────────────────── */

function ComparisonTableView({ block, ctx }: { block: ComparisonTableBlock; ctx: RegionContext }) {
  const p = block.props;
  const rows = p.rows ?? [];
  const columns = p.columns ?? [];
  const highlight = p.highlightCol ?? -1;
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        <div className="mt-8 overflow-x-auto" data-lp-el="table">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <thead>
              <tr>
                <th className="p-3 text-left" />
                {columns.map((c, ci) => (
                  <th
                    key={c.id}
                    className={`p-3 text-center ${ci === highlight ? "rounded-t-xl bg-zinc-900 text-white" : "text-zinc-900"}`}
                    data-lp-el="column"
                  >
                    <div className="text-base font-bold">{renderLocalizedContent(c.name, ctx)}</div>
                    {c.price ? <div className="mt-1 text-sm opacity-80">{c.price}</div> : null}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={r.id} className="border-t border-zinc-200">
                  <th className="p-3 text-left font-medium text-zinc-700" data-lp-el="row">
                    {renderLocalizedContent(r.label, ctx)}
                  </th>
                  {columns.map((c, ci) => (
                    <td key={c.id} className={`p-3 text-center ${ci === highlight ? "bg-zinc-50" : ""}`}>
                      {c.values?.[ri] ? (
                        <span className="text-emerald-600">✓</span>
                      ) : (
                        <span className="text-zinc-300">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Leaf>
  );
}

/* ── Team grid ─────────────────────────────────────────────────────────────── */

function TeamView({ block, ctx }: { block: TeamBlock; ctx: RegionContext }) {
  const p = block.props;
  const members = p.members ?? [];
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        <Heading text={p.heading} ctx={ctx} center />
        {p.subheading ? (
          <p className="mt-3 text-center text-zinc-600" data-lp-el="subheading">
            {renderLocalizedContent(p.subheading, ctx)}
          </p>
        ) : null}
        <div className={`mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 ${cols(p.columns ?? 3)}`}>
          {members.map((m) => (
            <div key={m.id} className="rounded-2xl border border-zinc-200 bg-white p-7 text-center shadow-sm" data-lp-el="item">
              {m.image ? (
                <img src={m.image} alt={m.name} className="mx-auto h-24 w-24 rounded-full object-cover" />
              ) : (
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[color:var(--theme-surface,#f4f4f5)] text-2xl font-bold tracking-wide text-[color:var(--theme-heading,#11467B)]">
                  {initialsOf(m.name)}
                </div>
              )}
              <h3 className="mt-5 text-lg font-semibold text-zinc-900" data-lp-el="name">
                {renderLocalizedContent(m.name, ctx)}
              </h3>
              {m.role ? <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500">{m.role}</p> : null}
              {m.bio ? <p className="mt-4 text-sm leading-relaxed text-zinc-600">{renderLocalizedContent(m.bio, ctx)}</p> : null}
              {m.link ? (
                <a href={m.link} className="mt-4 inline-block text-sm font-medium text-zinc-900 hover:underline">
                  View profile
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </Leaf>
  );
}

function StorefrontUtilitiesView({ block }: { block: StorefrontUtilitiesBlock; ctx: RegionContext }) {
  const p = block.props;
  return (
    <Leaf block={block} padded={false}>
      <StorefrontUtilities
        showCart={p.showCart}
        showWishlist={p.showWishlist}
        showOrders={p.showOrders}
        showSearch={p.showSearch}
        cartLabel={p.cartLabel}
        wishlistLabel={p.wishlistLabel}
        ordersLabel={p.ordersLabel}
        searchLabel={p.searchLabel}
        showLabels={p.showLabels}
        showBadges={p.showBadges}
        showZeroCount={p.showZeroCount}
        layout={p.layout}
        align={p.align}
        gap={p.gap}
      />
    </Leaf>
  );
}

/* ── Advance accordion slider ─────────────────────────────────────────────── */

const ACCORDION_SLIDER_HEIGHTS: Record<string, number> = {
  default: 320,
  sm: 200,
  md: 320,
  lg: 480,
  xl: 640,
};

function accordionSliderHeight(height: string | undefined, customHeight: unknown): number {
  if (height === "custom") {
    const n = Number(customHeight);
    return Number.isFinite(n) && n > 0 ? Math.max(80, Math.min(2000, n)) : 320;
  }
  return ACCORDION_SLIDER_HEIGHTS[height ?? "default"] ?? ACCORDION_SLIDER_HEIGHTS.default;
}

function AccordionSliderView({ block, ctx }: { block: Block; ctx: RegionContext }) {
  const p = block.props as {
    heading?: string;
    subheading?: string;
    items?: Array<{
      id: string;
      title: string;
      content?: string;
      contentType?: "slider" | "block";
      slides?: Array<{ src?: string; alt?: string; title?: string; caption?: string; url?: string }>;
      block?: Block;
    }>;
    slides?: Array<{ src?: string; alt?: string; title?: string; caption?: string; url?: string }>;
    height?: string;
    customHeight?: number;
    showArrows?: boolean;
    showDots?: boolean;
  };
  const items = p.items ?? [];
  const [active, setActive] = React.useState(0);
  const [slideIndex, setSlideIndex] = React.useState(0);
  const activeItem = items[active];
  const heightPx = accordionSliderHeight(p.height, p.customHeight);
  const showsBlock = activeItem?.contentType === "block" && Boolean(activeItem.block);
  // Each accordion item has its own slides. Fall back to legacy shared slides for older blocks.
  const slides = activeItem?.slides ?? p.slides ?? [];
  const safeIndex = slides.length ? Math.min(slideIndex, slides.length - 1) : 0;
  const current = slides[safeIndex];
  const selectItem = (i: number) => {
    setActive(i);
    setSlideIndex(0);
  };
  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        {p.heading ? <Heading text={p.heading} ctx={ctx} /> : null}
        {p.subheading ? <p className="mt-2 text-sm text-zinc-600">{renderLocalizedContent(p.subheading, ctx)}</p> : null}
        <div className="mt-6 grid gap-6 md:grid-cols-[260px_1fr]">
          <div className="space-y-2">
            {items.map((item, i) => (
              <button
                key={item.id ?? i}
                type="button"
                data-lp-el="item"
                onClick={() => selectItem(i)}
                className={`w-full rounded-lg px-4 py-3 text-left text-sm font-medium transition ${
                  active === i ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-800 hover:bg-slate-200"
                }`}
              >
                {item.title}
              </button>
            ))}
          </div>
          {showsBlock && activeItem?.block ? (
            <div className="min-w-0" data-lp-el="slide">
              <BlockRenderer blocks={[activeItem.block]} ctx={ctx} />
            </div>
          ) : (
            <div className="relative overflow-hidden rounded-xl bg-slate-100" data-lp-el="slide">
              {current?.src ? (
                <img src={current.src} alt={current.alt ?? ""} className="w-full object-cover" style={{ height: heightPx }} />
              ) : (
                <div className="flex items-center justify-center text-sm text-slate-500" style={{ height: heightPx }}>
                  No slide
                </div>
              )}
              {(p.showArrows ?? true) && slides.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSlideIndex((i) => (i - 1 + slides.length) % slides.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 px-3 py-1 text-lg"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => setSlideIndex((i) => (i + 1) % slides.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 px-3 py-1 text-lg"
                  >
                    ›
                  </button>
                </>
              ) : null}
              {(p.showDots ?? true) && slides.length > 1 ? (
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1">
                  {slides.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Go to slide ${i + 1}`}
                      onClick={() => setSlideIndex(i)}
                      className={`h-1.5 w-6 rounded-full ${i === safeIndex ? "bg-white" : "bg-white/50"}`}
                    />
                  ))}
                </div>
              ) : null}
              {current?.title || current?.caption || activeItem?.content ? (
                <div className="absolute bottom-0 left-0 right-0 space-y-1 bg-black/50 p-4 text-white">
                  {current?.title ? <p className="text-base font-semibold">{current.title}</p> : null}
                  {current?.caption ? <p className="text-sm">{current.caption}</p> : null}
                  {activeItem?.content ? <p className="text-sm">{activeItem.content}</p> : null}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Latest content slider ───────────────────────────────────────────────── */

type LatestSliderItem = {
  id: string;
  title: string;
  subtitle: string | null;
  image: string | null;
  url: string | null;
  badge: string | null;
  publishedAt?: string | null;
};

const LATEST_RATIOS: Record<string, string> = {
  "2:1": "2 / 1",
  "16:9": "16 / 9",
  "4:3": "4 / 3",
  "1:1": "1 / 1",
  "21:9": "21 / 9",
};

type LatestSliderIdProps = {
  categoryIds?: string[];
  categoryId?: string;
  sectionIds?: string[];
  sectionId?: string;
  topicIds?: string[];
  topicId?: string;
};

function latestSliderIds(
  props: LatestSliderIdProps,
  key: "categoryIds" | "sectionIds" | "topicIds",
): string[] {
  const list = props[key];
  if (Array.isArray(list) && list.length) return list.filter(Boolean);
  const legacy = props[key === "categoryIds" ? "categoryId" : key === "sectionIds" ? "sectionId" : "topicId"];
  return legacy ? [legacy] : [];
}

function formatPublishedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function LatestContentSliderView({ block, ctx }: { block: LatestContentSliderBlock; ctx: RegionContext }) {
  const p = block.props;
  const source = p.contentSource && p.contentSource !== ("static" as string) ? p.contentSource : "articles";
  const [items, setItems] = useState<LatestSliderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);

  const categoryIds = latestSliderIds(p, "categoryIds");
  const sectionIds = latestSliderIds(p, "sectionIds");
  const topicIds = latestSliderIds(p, "topicIds");
  const queryKey = [
    source,
    categoryIds.join(","),
    sectionIds.join(","),
    topicIds.join(","),
    p.limit,
    p.orderBy,
    p.sortOrder,
  ].join("|");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      source,
      categoryIds: categoryIds.join(","),
      sectionIds: sectionIds.join(","),
      topicIds: topicIds.join(","),
      limit: String(p.limit ?? 5),
      orderBy: p.orderBy ?? "date",
      sortOrder: p.sortOrder ?? "desc",
    });
    fetch(`/api/content-slider?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed to load slider content."))))
      .then((data) => {
        if (!cancelled) {
          setItems(Array.isArray(data?.items) ? data.items : []);
          setIndex(0);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load slider content.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  useEffect(() => {
    if (!p.autoplay || hovered || items.length <= 1) return;
    const delay = Math.max(1500, Number(p.autoplayDelay) || 5000);
    const id = window.setInterval(() => setIndex((i) => (i + 1) % items.length), delay);
    return () => window.clearInterval(id);
  }, [p.autoplay, p.autoplayDelay, hovered, items.length]);

  const ratio = p.aspectRatio ?? "2:1";
  const frameStyle: React.CSSProperties =
    ratio === "custom"
      ? { height: Math.max(120, Math.min(2000, Number(p.customHeight) || 400)) }
      : { aspectRatio: LATEST_RATIOS[ratio] ?? LATEST_RATIOS["2:1"] };

  const safeIndex = items.length ? Math.min(index, items.length - 1) : 0;
  const current = items[safeIndex];

  const metaFor = (item: LatestSliderItem): string => {
    const metaType = p.metaType ?? "date";
    if (metaType === "none") return "";
    if (metaType === "date") {
      if (item.publishedAt) {
        const formatted = formatPublishedDate(item.publishedAt);
        if (formatted) {
          const prefix = p.metaPrefix ?? "Published";
          return renderLocalizedContent(prefix ? `${prefix} ${formatted}` : formatted, ctx);
        }
      }
      return renderLocalizedContent(item.subtitle || item.badge || "", ctx);
    }
    if (metaType === "description") return renderLocalizedContent(item.subtitle ?? "", ctx);
    return renderLocalizedContent(item.badge ?? "", ctx);
  };

  const showTitle = p.showTitle !== false;
  const showIndicators = p.showIndicators !== false;

  return (
    <Leaf block={block}>
      <div className="mx-auto max-w-6xl">
        {error ? (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
        ) : loading ? (
          <div className="animate-pulse rounded-xl bg-zinc-100" style={frameStyle} />
        ) : !current ? (
          <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-zinc-300 text-sm text-zinc-400">
            No content to show yet
          </div>
        ) : (
          <div
            data-lp-el="container"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            <div
              className="relative overflow-hidden rounded-xl border border-white/20 bg-zinc-900 shadow-sm"
              style={frameStyle}
              data-lp-el="item"
            >
              {current.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={current.image}
                  alt={renderLocalizedContent(current.title, ctx)}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover"
                  data-lp-el="image"
                />
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25" aria-hidden />
              <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center text-white sm:px-10">
                {showTitle && current.title ? (
                  <div
                    className="max-w-3xl text-2xl font-bold leading-tight sm:text-3xl md:text-4xl"
                    data-lp-el="title"
                  >
                    {current.url ? (
                      <a href={current.url} className="hover:underline">
                        {renderLocalizedContent(current.title, ctx)}
                      </a>
                    ) : (
                      renderLocalizedContent(current.title, ctx)
                    )}
                  </div>
                ) : null}
                {metaFor(current) ? (
                  <div className="mt-2 max-w-2xl text-base italic opacity-90 sm:text-lg md:text-xl" data-lp-el="meta">
                    {metaFor(current)}
                  </div>
                ) : null}
              </div>
              {p.showArrows && items.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() => setIndex((i) => (i - 1 + items.length) % items.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-lg leading-none text-white hover:bg-black/70"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setIndex((i) => (i + 1) % items.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-lg leading-none text-white hover:bg-black/70"
                  >
                    ›
                  </button>
                </>
              ) : null}
            </div>
            {showIndicators && items.length > 1 ? (
              <div className="mt-3 flex items-center justify-center gap-2" data-lp-el="indicators">
                {items.map((item, i) => (
                  <button
                    key={item.id ?? i}
                    type="button"
                    aria-label={`Go to slide ${i + 1}`}
                    aria-current={i === safeIndex}
                    onClick={() => setIndex(i)}
                    className={`h-1.5 w-9 rounded-sm bg-current transition-opacity sm:w-12 ${
                      i === safeIndex ? "opacity-100" : "opacity-40 hover:opacity-70"
                    }`}
                  />
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </Leaf>
  );
}

/* ── Latest content list ─────────────────────────────────────────────────── */

function formatShortDateParts(iso: string): { day: string; year: string } | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date);
  const dayNum = new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: "UTC" }).format(date);
  const year = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "UTC" }).format(date);
  return { day: `${month}. ${dayNum}`, year };
}

/** Show description HTML as real tags (for example <p>) instead of literal text. */
function LatestDescription({ html, className }: { html: string; className: string }) {
  if (/<\/?[a-z][^>]*>/i.test(html)) {
    return (
      <div
        className={`${className} [&_p]:m-0 [&_p]:inline`}
        data-lp-el="description"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return (
    <p className={className} data-lp-el="description">
      {html}
    </p>
  );
}

function LatestContentListView({ block, ctx }: { block: LatestContentListBlock; ctx: RegionContext }) {
  const p = block.props;
  const source = p.contentSource && p.contentSource !== ("static" as string) ? p.contentSource : "articles";
  const [items, setItems] = useState<LatestSliderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const categoryIds = latestSliderIds(p, "categoryIds");
  const sectionIds = latestSliderIds(p, "sectionIds");
  const topicIds = latestSliderIds(p, "topicIds");
  const queryKey = [
    source,
    categoryIds.join(","),
    sectionIds.join(","),
    topicIds.join(","),
    p.limit,
    p.orderBy,
    p.sortOrder,
  ].join("|");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      source,
      categoryIds: categoryIds.join(","),
      sectionIds: sectionIds.join(","),
      topicIds: topicIds.join(","),
      limit: String(p.limit ?? 4),
      orderBy: p.orderBy ?? "date",
      sortOrder: p.sortOrder ?? "desc",
    });
    fetch(`/api/content-slider?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Failed to load content."))))
      .then((data) => {
        if (!cancelled) setItems(Array.isArray(data?.items) ? data.items : []);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load content.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  const layout = p.layout ?? "cards";
  const showImage = p.showImage !== false && layout !== "minimal";
  const showTitle = p.showTitle !== false;
  const showDescription = p.showDescription !== false && layout !== "minimal";
  const showBadge = p.showBadge !== false && layout === "cards";
  const showDate = p.showDate !== false;
  const shortDate = p.dateFormat !== "long";

  const metaParts = (item: LatestSliderItem): { day: string; year?: string } | null => {
    if (!showDate || !item.publishedAt) return null;
    if (shortDate) {
      const parts = formatShortDateParts(item.publishedAt);
      return parts ? { day: parts.day, year: parts.year } : null;
    }
    const formatted = formatPublishedDate(item.publishedAt);
    return formatted ? { day: formatted } : null;
  };

  const thumb = (item: LatestSliderItem, className: string) => {
    if (!showImage) return null;
    const title = renderLocalizedContent(item.title, ctx);
    return (
      <div
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-zinc-800 text-lg font-bold text-white ${className}`}
        data-lp-el="image"
      >
        {item.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image}
            alt={title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <span aria-hidden>{(title || "?").slice(0, 1).toUpperCase()}</span>
        )}
      </div>
    );
  };

  const moreLabel = (p.moreLabel ?? "").trim();
  const moreHref = (p.moreUrl ?? "").trim() || (source === "articles" ? "/articles" : "");

  return (
    <Leaf block={block}>
      <div className="w-full" data-lp-el="container">
        {error ? (
          <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">{error}</div>
        ) : loading ? (
          <div className="space-y-3">
            {Array.from({ length: Math.max(1, Math.min(6, p.limit ?? 4)) }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-100" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-[160px] items-center justify-center rounded-xl border border-dashed border-zinc-300 text-sm text-zinc-400">
            No content to show yet
          </div>
        ) : layout === "cards" ? (
          <div className="space-y-3">
            {items.map((item, i) => {
              const meta = metaParts(item);
              const body = (
                <>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5" data-lp-el="meta">
                      {showTitle && item.title ? (
                        <span className="text-base font-bold leading-snug sm:text-lg" data-lp-el="title">
                          {renderLocalizedContent(item.title, ctx)}
                        </span>
                      ) : null}
                      {meta ? (
                        <span className="text-sm font-semibold sm:text-base">
                          <span aria-hidden>→ </span>
                          {meta.day}
                          {meta.year ? <span className="italic font-normal opacity-70"> ({meta.year})</span> : null}
                        </span>
                      ) : null}
                    </div>
                    {showDescription && item.subtitle ? (
                      <LatestDescription
                        className="mt-1 line-clamp-2 text-sm text-zinc-300"
                        html={renderLocalizedContent(item.subtitle, ctx)}
                      />
                    ) : null}
                    {showBadge && item.badge ? (
                      <span className="mt-3 text-xs text-zinc-400 sm:mt-auto sm:pt-3" data-lp-el="badge">
                        ({renderLocalizedContent(item.badge, ctx)})
                      </span>
                    ) : null}
                  </div>
                  {thumb(item, "h-24 w-24")}
                </>
              );
              const cardCls = "flex gap-4 rounded-xl bg-zinc-900 p-4 text-white shadow-sm";
              return item.url ? (
                <a key={item.id ?? i} href={item.url} className={`${cardCls} hover:opacity-95`} data-lp-el="item">
                  {body}
                </a>
              ) : (
                <div key={item.id ?? i} className={cardCls} data-lp-el="item">
                  {body}
                </div>
              );
            })}
          </div>
        ) : layout === "compact" ? (
          <div className="divide-y divide-zinc-200">
            {items.map((item, i) => {
              const meta = metaParts(item);
              const body = (
                <>
                  {thumb(item, "h-16 w-16")}
                  <div className="min-w-0 flex-1">
                    {showTitle && item.title ? (
                      <span className="block text-sm font-semibold leading-snug text-zinc-900" data-lp-el="title">
                        {renderLocalizedContent(item.title, ctx)}
                      </span>
                    ) : null}
                    {meta ? (
                      <span className="mt-0.5 block text-xs text-zinc-500" data-lp-el="meta">
                        {meta.day}
                        {meta.year ? ` (${meta.year})` : ""}
                      </span>
                    ) : null}
                    {showDescription && item.subtitle ? (
                      <LatestDescription
                        className="mt-1 line-clamp-2 text-xs text-zinc-600"
                        html={renderLocalizedContent(item.subtitle, ctx)}
                      />
                    ) : null}
                  </div>
                </>
              );
              return item.url ? (
                <a key={item.id ?? i} href={item.url} className="flex items-start gap-3 py-3 hover:opacity-80" data-lp-el="item">
                  {body}
                </a>
              ) : (
                <div key={item.id ?? i} className="flex items-start gap-3 py-3" data-lp-el="item">
                  {body}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="divide-y divide-zinc-200">
            {items.map((item, i) => {
              const meta = metaParts(item);
              const rowCls = "flex items-baseline justify-between gap-3 py-2";
              const inner = (
                <>
                  {showTitle && item.title ? (
                    <span className="text-sm font-medium text-zinc-900" data-lp-el="title">
                      {renderLocalizedContent(item.title, ctx)}
                    </span>
                  ) : null}
                  {meta ? (
                    <span className="shrink-0 text-xs text-zinc-500" data-lp-el="meta">
                      {meta.day}
                      {meta.year ? ` (${meta.year})` : ""}
                    </span>
                  ) : null}
                </>
              );
              return item.url ? (
                <a key={item.id ?? i} href={item.url} className={`${rowCls} hover:opacity-80`} data-lp-el="item">
                  {inner}
                </a>
              ) : (
                <div key={item.id ?? i} className={rowCls} data-lp-el="item">
                  {inner}
                </div>
              );
            })}
          </div>
        )}
        {moreLabel ? (
          moreHref ? (
            <a
              href={moreHref}
              className="mt-4 flex w-full items-center justify-between rounded-xl bg-white px-5 py-3 text-sm font-medium text-zinc-900 shadow-sm ring-1 ring-zinc-200 hover:bg-zinc-50"
              data-lp-el="more"
            >
              <span>{moreLabel}</span>
              <span aria-hidden>→</span>
            </a>
          ) : (
            <div
              className="mt-4 flex w-full items-center justify-between rounded-xl bg-white px-5 py-3 text-sm font-medium text-zinc-900 shadow-sm ring-1 ring-zinc-200"
              data-lp-el="more"
            >
              <span>{moreLabel}</span>
              <span aria-hidden>→</span>
            </div>
          )
        ) : null}
      </div>
    </Leaf>
  );
}

/* ── Company widget info ─────────────────────────────────────────────────── */

function CompanyWidgetSocialIcon({ network }: { network: string }) {
  const n = (network ?? "").trim().toLowerCase();
  if (n === "facebook") {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
        <path d="M12 2a10 10 0 1 0-1.56 19.88v-7.06H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.82h-2.34v7.06A10 10 0 0 0 12 2Z" />
      </svg>
    );
  }
  if (n === "instagram") {
    return (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  return <span className="text-base font-bold uppercase leading-none">{SOCIAL_GLYPHS[n] ?? n[0]?.toUpperCase() ?? "•"}</span>;
}

function CompanyWidgetInfoView({ block, ctx }: { block: CompanyWidgetInfoBlock; ctx: RegionContext }) {
  const p = block.props;
  const name = renderLocalizedContent(p.companyName ?? "", ctx);
  const tagline = renderLocalizedContent(p.tagline ?? "", ctx);
  const description = renderLocalizedContent(p.description ?? "", ctx);
  const paragraphs = description
    .split(/\n\s*\n/)
    .map((para) => para.trim())
    .filter(Boolean);
  const buttonLabel = renderLocalizedContent(p.buttonLabel ?? "", ctx);
  const socials = (p.socialLinks ?? []).filter((link) => link && link.network && link.network.trim());
  const maxWidth = Math.max(200, Math.min(1200, Number(p.maxWidth) || 420));
  const padding = Math.max(0, Math.min(160, Number(p.padding) || 0));
  const radius = Math.max(0, Math.min(64, Number(p.borderRadius) || 0));
  const showBorder = p.showBorder !== false;
  const cardStyle: React.CSSProperties = {
    maxWidth,
    padding,
    borderRadius: radius,
    backgroundColor: p.bgColor || "#eef0f2",
    color: p.textColor || "#1c1c1c",
    border: showBorder ? `1px solid ${p.borderColor || "#d4d8db"}` : undefined,
  };
  const buttonStyle: React.CSSProperties = {
    backgroundColor: p.buttonBgColor || "#1f4e63",
    color: p.buttonTextColor || "#ffffff",
    borderRadius: Math.max(0, Math.min(999, radius + 2)),
  };
  return (
    <Leaf block={block}>
      <div className="mx-auto" style={{ maxWidth }} data-lp-el="container">
        <div className="flex flex-col items-center text-center" style={cardStyle} data-lp-el="card">
          {p.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={p.logo}
              alt={name}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="mx-auto mb-6 w-full max-w-[260px] object-contain"
              data-lp-el="logo"
            />
          ) : name ? (
            <div
              className="mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-black/5 text-3xl font-bold"
              aria-hidden
              data-lp-el="logo"
            >
              {name.slice(0, 1).toUpperCase()}
            </div>
          ) : null}
          {name ? (
            <div className="mb-3 text-sm font-semibold uppercase tracking-[0.2em]" data-lp-el="name">
              {name}
            </div>
          ) : null}
          {tagline ? (
            <p className="mb-4 text-lg italic leading-relaxed sm:text-xl" data-lp-el="tagline">
              {tagline}
            </p>
          ) : null}
          {paragraphs.length ? (
            <div className="space-y-4 text-base leading-relaxed" data-lp-el="description">
              {paragraphs.map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          ) : null}
          {buttonLabel ? (
            <a
              href={p.buttonUrl || "#"}
              target={p.buttonNewTab ? "_blank" : undefined}
              rel={p.buttonNewTab ? "noopener noreferrer" : undefined}
              className="mt-7 inline-block px-7 py-3 text-sm font-medium uppercase tracking-wide hover:opacity-90"
              style={buttonStyle}
              data-lp-el="button"
            >
              {buttonLabel}
            </a>
          ) : null}
          {socials.length ? (
            <div className="mt-6 flex items-center justify-center gap-5" data-lp-el="socials">
              {socials.map((link) => (
                <a
                  key={link.id || link.network}
                  href={link.url?.trim() || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={link.network}
                  className="inline-flex items-center justify-center hover:opacity-70"
                  data-lp-el="socialItem"
                >
                  <CompanyWidgetSocialIcon network={link.network} />
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </Leaf>
  );
}

/* ── Registry ──────────────────────────────────────────────────────────────── */

export const SHARED_RENDERERS: Record<string, React.ComponentType<RenderProps>> = {
  pricing: (props) => <PricingView {...(props as { block: PricingBlock; ctx: RegionContext })} />,
  leadForm: (props) => <LeadFormView {...(props as { block: LeadFormBlock; ctx: RegionContext })} />,
  customAdvanceForm: (props) => <CustomAdvanceFormView {...(props as { block: CustomAdvanceFormBlock; ctx: RegionContext })} />,
  blogCategories: (props) => <BlogCategoriesView {...(props as { block: BlogCategoriesBlock; ctx: RegionContext })} />,
  stats: (props) => <StatsView {...(props as { block: StatsBlock; ctx: RegionContext })} />,
  logos: (props) => <LogosView {...(props as { block: LogosBlock; ctx: RegionContext })} />,
  tabs: (props) => <TabsView {...(props as { block: TabsBlock; ctx: RegionContext })} />,
  searchHero: (props) => <SearchHeroView {...(props as { block: SearchHeroBlock; ctx: RegionContext })} />,
  listingCategories: ({ block, ctx }) => (
    <CategoryGridView block={block as ListingCategoriesBlock} ctx={ctx} basePath={(block.props as ListingCategoriesBlock["props"]).basePath || "/g/"} />
  ),
  featuredListings: (props) => <FeaturedListingsView {...(props as { block: FeaturedListingsBlock; ctx: RegionContext })} />,
  mapListings: (props) => <MapListingsView {...(props as { block: MapListingsBlock; ctx: RegionContext })} />,
  toc: (props) => <TocView {...(props as { block: TocBlock; ctx: RegionContext })} />,
  relatedPosts: (props) => <RelatedPostsView {...(props as { block: RelatedPostsBlock; ctx: RegionContext })} />,
  authorBio: (props) => <AuthorBioView {...(props as { block: AuthorBioBlock; ctx: RegionContext })} />,
  shareButtons: (props) => <ShareButtonsView {...(props as { block: ShareButtonsBlock; ctx: RegionContext })} />,
  postMeta: (props) => <PostMetaView {...(props as { block: PostMetaBlock; ctx: RegionContext })} />,
  newsletter: (props) => <NewsletterView {...(props as { block: NewsletterBlock; ctx: RegionContext })} />,
  productCategories: ({ block, ctx }) => (
    <CategoryGridView block={block as ProductCategoriesBlock} ctx={ctx} basePath={(block.props as ProductCategoriesBlock["props"]).basePath || "/g/"} />
  ),
  productSpotlight: (props) => <ProductSpotlightView {...(props as { block: ProductSpotlightBlock; ctx: RegionContext })} />,
  announcement: (props) => <AnnouncementView {...(props as { block: AnnouncementBlock; ctx: RegionContext })} />,
  breadcrumbs: (props) => <BreadcrumbsView {...(props as { block: BreadcrumbsBlock; ctx: RegionContext })} />,
  socialLinks: (props) => <SocialLinksView {...(props as { block: SocialLinksBlock; ctx: RegionContext })} />,
  countdown: (props) => <CountdownView {...(props as { block: CountdownBlock; ctx: RegionContext })} />,
  gallery: (props) => <GalleryView {...(props as { block: GalleryBlock; ctx: RegionContext })} />,
  steps: (props) => <StepsView {...(props as { block: StepsBlock; ctx: RegionContext })} />,
  shapeDivider: (props) => <ShapeDividerView {...(props as { block: ShapeDividerBlock; ctx: RegionContext })} />,
  reviews: (props) => <ReviewsView {...(props as { block: ReviewsBlock; ctx: RegionContext })} />,
  relatedListings: (props) => <RelatedListingsView {...(props as { block: RelatedListingsBlock; ctx: RegionContext })} />,
  businessInfo: (props) => <BusinessInfoView {...(props as { block: BusinessInfoBlock; ctx: RegionContext })} />,
  facetBar: (props) => <FacetBarView {...(props as { block: FacetBarBlock; ctx: RegionContext })} />,
  comparisonTable: (props) => <ComparisonTableView {...(props as { block: ComparisonTableBlock; ctx: RegionContext })} />,
  team: (props) => <TeamView {...(props as { block: TeamBlock; ctx: RegionContext })} />,
  storefrontUtilities: (props) => <StorefrontUtilitiesView {...(props as { block: StorefrontUtilitiesBlock; ctx: RegionContext })} />,
  advanceAccordionSlider: (props) => <AccordionSliderView {...(props as { block: Block; ctx: RegionContext })} />,
  latestContentSlider: (props) => <LatestContentSliderView {...(props as { block: LatestContentSliderBlock; ctx: RegionContext })} />,
  latestContentList: (props) => <LatestContentListView {...(props as { block: LatestContentListBlock; ctx: RegionContext })} />,
  companyWidgetInfo: (props) => <CompanyWidgetInfoView {...(props as { block: CompanyWidgetInfoBlock; ctx: RegionContext })} />,
};

export const SHARED_BLOCK_TYPE_KEYS = Object.keys(SHARED_RENDERERS);
