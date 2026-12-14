"use client";

/**
 * Geo Category Template Builder — Public Block Renderer
 *
 * Renders geo category template blocks for the public /g/* pages. Geo blocks
 * (hero, content, region nav, listings, FAQ, sidebar) render here; standard
 * blocks are delegated to the blog template renderer so both builders share
 * one implementation of the shared block library.
 */
import { Suspense, createContext, useContext, useId, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import RegionFilterBar from "@/components/RegionFilterBar";
import type { Block } from "@/lib/page-builder/types";
import { isRowBlock, isSectionBlock } from "@/lib/page-builder/types";
import { resolveColumnWidths, renderColumnSpanClass } from "@/lib/page-builder/spans";
import { styleScopeClass, renderStyleGuide, scopeDynamicStyle } from "@/lib/page-builder/style";
import type { StyleBreakpoints } from "@/lib/page-builder/types";
import { elementStylesNode, renderElementStyles, type ElementStyle, type ElementStyles } from "@/lib/page-builder/element-style";
import {
  getEntranceAnimationClass,
  getVisibilityClasses,
  getHeightStyle,
  getBackgroundStyle,
  renderOverlay,
  renderShapeDivider,
  getStickyStyle,
  getTypographyScopeStyle,
  getVerticalAlignStyle,
  resolveTag,
  buildTransformCss,
  getAdvancedPositionStyle,
  getGridItemStyle,
  getMaskStyle,
  getAdvancedHoverTransition,
  buildAdvancedHoverCss,
  hasAdvancedHover,
  parseCustomAttributes,
  getCacheAttribute,
  scopeCustomCss,
  isDateConditionVisible,
  needsClientGate,
} from "../page-builder/renderHelpers";
import { BlockAdvancedFrame, DisplayConditionGate } from "../page-builder/advanced-ui";
import { sanitizeHtml } from "@/lib/style-guide";
import { BlogTemplateBlockRenderer } from "../blog-template-builder/BlogTemplateRenderer";
import { SliderRegionProvider } from "../page-builder/ContentSliderFrontend";
import { renderLocalizedContent, type RegionContext } from "@/lib/localization/render";
import { resolveRegionHeading } from "@/lib/seo/geo-tokens";
import type { ContainerSettings, GeoSidebarWidget } from "@/lib/geo-category-template/types";
import {
  resolveGeoBindingValue,
  resolveGeoBlockBindings,
  resolveGeoPropsBindings,
  type GeoBindingData,
  type GeoPageKind,
} from "@/lib/geo-category-template/geo-bindings";

/* ── Geo Data Context ─────────────────────────────────────────────────────── */

export interface GeoStateLink {
  slug: string;
  state: string;
  stateFull: string;
  url: string;
  cities?: GeoCityLink[];
}

export interface GeoTemplateListing {
  id: string;
  title: string;
  slug: string;
  href: string;
  summary?: string | null;
  city?: string | null;
  state?: string | null;
  image?: string | null;
  tier?: string | null;
}

export interface GeoFaqItem {
  q: string;
  a: string;
}

export interface GeoCityLink {
  slug: string;
  name: string;
  url: string;
}

export interface GeoTopicLink {
  slug: string;
  title: string;
  url: string;
}

export interface GeoTemplateContextValue {
  geo?: GeoBindingData | null;
  pageKind?: GeoPageKind | null;
  states?: GeoStateLink[];
  topics?: GeoTopicLink[];
  faq?: GeoFaqItem[];
  listings?: GeoTemplateListing[];
  /** Child-region links for a state page (feeds geoRegionChips). */
  cities?: GeoCityLink[];
  /** Page-specific replacement for the geoListings block body (region pages
   *  inject their sort/filter/pagination + rich listing cards here). */
  listingsSlot?: React.ReactNode;
  viewport?: "desktop" | "tablet" | "mobile";
}

export const GeoDataContext = createContext<GeoTemplateContextValue>({});

/* ── Style Scope Helper ───────────────────────────────────────────────────── */

function styleScope(block: Block, inner: React.ReactNode): React.ReactNode {
  const props = block.props as { style?: StyleBreakpoints; elementStyles?: ElementStyles };
  const css = renderStyleGuide(block.id, props.style);
  const elementCss = renderElementStyles(block.id, props.elementStyles);
  // Only add the scope wrapper when there is something to scope — avoids an
  // extra flex child around rows/sections that would otherwise change layout.
  if (!css && !elementCss) return inner;
  return (
    <>
      {css ? <style>{css}</style> : null}
      {elementStylesNode(block.id, props.elementStyles)}
      <div className={styleScopeClass(block.id)}>{inner}</div>
    </>
  );
}

/* ── Row Renderer (geo — binding-aware) ───────────────────────────────────── */

function GeoRowRenderer({ block }: { block: Block }) {
  const { geo } = useContext(GeoDataContext);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = resolveGeoPropsBindings("row", block.props as Record<string, unknown>, geo) as any;

  const bgStyle = getBackgroundStyle({
    bgType: p.bgType,
    bgColor: p.bgColor,
    bgImage: p.bgImage,
    bgSize: p.bgSize,
    bgPosition: p.bgPosition,
    bgRepeat: p.bgRepeat,
    bgGradientStart: p.bgGradientStart,
    bgGradientEnd: p.bgGradientEnd,
    bgGradientAngle: p.bgGradientAngle,
  });

  const rowStyle: React.CSSProperties = {
    width: "100%",
    ...bgStyle,
    color: p.textColor,
    paddingTop: p.padding?.top ?? p.paddingY,
    paddingRight: p.padding?.right,
    paddingBottom: p.padding?.bottom ?? p.paddingY,
    paddingLeft: p.padding?.left,
    marginTop: p.margin?.top,
    marginRight: p.margin?.right,
    marginBottom: p.margin?.bottom,
    marginLeft: p.margin?.left,
    borderStyle: p.borderStyle !== "none" ? p.borderStyle : undefined,
    borderWidth: p.borderWidth,
    borderColor: p.borderColor,
    borderRadius: p.borderRadius,
    boxShadow: p.boxShadow,
    zIndex: p.zindex || undefined,
    position: "relative",
    overflow: p.overflow && p.overflow !== "default" ? p.overflow : undefined,
    ...getStickyStyle(p.sticky),
    ...getAdvancedPositionStyle(p.position as string),
    ...getGridItemStyle(p.gridColumnSpan, p.gridRowSpan),
    ...(buildTransformCss(p) ? { transform: buildTransformCss(p) } : {}),
    ...getMaskStyle(p.mask as boolean),
    ...(hasAdvancedHover(p) ? getAdvancedHoverTransition() : {}),
  };

  const heightStyle = getHeightStyle(p.height, p.minHeight);
  if (heightStyle) Object.assign(rowStyle, heightStyle);

  const animClass = getEntranceAnimationClass(p.entranceAnimation);
  const visClass = getVisibilityClasses({
    hideOnDesktop: p.hideOnDesktop,
    hideOnTablet: p.hideOnTablet,
    hideOnMobile: p.hideOnMobile,
  });
  const showOnClasses = [
    p.showOnDesktop === false ? "pb-hide-desktop" : "",
    p.showOnTablet === false ? "pb-hide-tablet" : "",
    p.showOnMobile === false ? "pb-hide-mobile" : "",
  ].filter(Boolean).join(" ");
  const reverseTablet = p.reverseColumnsTablet ? "pb-reverse-tablet" : "";
  const reverseMobile = p.reverseColumnsMobile ? "pb-reverse-mobile" : "";
  const rowClasses = [animClass, visClass, showOnClasses, p.cssClasses].filter(Boolean).join(" ");

  const rowWidth = p.width ?? (p.fullWidth ? "full" : "boxed");
  if (rowWidth === "boxed") {
    rowStyle.maxWidth = p.maxWidth ? `${p.maxWidth}px` : "var(--theme-max-width, 1200px)";
    rowStyle.marginLeft = "auto";
    rowStyle.marginRight = "auto";
  }

  const RowTag = resolveTag(p.htmlTag, "div");

  const customCss = scopeCustomCss(p.customCss, block.id);
  const hoverCss = hasAdvancedHover(p) ? buildAdvancedHoverCss(block.id, p) : "";
  const rowAttrs = {
    ...parseCustomAttributes(p.customAttributes),
    ...getCacheAttribute(p.cacheSetting as string),
  };
  const dateVisible = isDateConditionVisible(p.displayCondition, p.displayConditionDate);
  const gateNeeded = needsClientGate(p.displayCondition);

  const rowScoped = scopeDynamicStyle(`${block.id}-row`, rowStyle);
  const gridScoped = scopeDynamicStyle(`${block.id}-grid`, {
    gap: p.gap,
    rowGap: p.gapRow,
    alignItems: p.align,
    flexDirection: p.direction === "column" ? "column" : undefined,
    flexWrap: p.wrap === "wrap" ? "wrap" : undefined,
    ...getVerticalAlignStyle(p.verticalAlign),
    ...getTypographyScopeStyle({
      headingColor: p.headingColor,
      textColor: p.textColor,
      linkColor: p.linkColor,
      linkHoverColor: p.linkHoverColor,
      textAlign: p.textAlign,
    }),
  });

  const rowElement = (
    // eslint-disable-next-line react-hooks/static-components -- resolveTag is a module-level TAG_MAP lookup, not created during render
    <RowTag id={p.cssId || undefined} className={[rowClasses, rowScoped.className].filter(Boolean).join(" ") || undefined} {...rowAttrs}>
      {rowScoped.node}
      {renderOverlay({ overlayColor: p.overlayColor, overlayOpacity: p.overlayOpacity })}
      {renderShapeDivider("top", p.shapeDividerTop, p.shapeDividerTopColor, p.shapeDividerTopWidth, p.shapeDividerTopHeight)}
      {renderShapeDivider("bottom", p.shapeDividerBottom, p.shapeDividerBottomColor, p.shapeDividerBottomWidth, p.shapeDividerBottomHeight)}
      <div className={`grid grid-cols-12 ${reverseTablet} ${reverseMobile} ${gridScoped.className}`.trim()}>
        {gridScoped.node}
        {p.columns.map((col: Record<string, unknown>, idx: number) => {
              const columnProps = resolveGeoPropsBindings("column", col, geo);
              const widths = resolveColumnWidths(col as never, p.stackOnMobile);
              const spanClass = renderColumnSpanClass(widths);
              const colStyle: React.CSSProperties = {
                backgroundColor: col.bgColor as string | undefined,
                backgroundImage: columnProps.bgImage ? `url(${columnProps.bgImage})` : undefined,
                backgroundPosition: columnProps.bgImage ? ((col.bgPosition as string) || "center center") : undefined,
                backgroundSize: columnProps.bgImage ? ((col.bgSize as string) || "cover") : undefined,
                backgroundRepeat: columnProps.bgImage ? ((col.bgRepeat as string) || "no-repeat") : undefined,
                borderStyle: col.borderStyle !== "none" ? (col.borderStyle as string) : undefined,
                borderWidth: col.borderWidth as number | undefined,
                borderColor: col.borderColor as string | undefined,
                borderRadius: col.borderRadius as number | undefined,
                boxShadow: col.boxShadow as string | undefined,
                marginTop: col.margin ? `${(col.margin as { top?: number }).top ?? 0}px` : undefined,
                marginRight: col.margin ? `${(col.margin as { right?: number }).right ?? 0}px` : undefined,
                marginBottom: col.margin ? `${(col.margin as { bottom?: number }).bottom ?? 0}px` : undefined,
                marginLeft: col.margin ? `${(col.margin as { left?: number }).left ?? 0}px` : undefined,
                paddingTop: col.padding ? `${(col.padding as { top?: number }).top ?? 0}px` : undefined,
                paddingRight: col.padding ? `${(col.padding as { right?: number }).right ?? 0}px` : undefined,
                paddingBottom: col.padding ? `${(col.padding as { bottom?: number }).bottom ?? 0}px` : undefined,
                paddingLeft: col.padding ? `${(col.padding as { left?: number }).left ?? 0}px` : undefined,
                zIndex: col.zindex as number | undefined,
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: (col.justifyContent as string) ?? "flex-start",
                alignItems: (col.alignItems as string) ?? "stretch",
                minHeight: col.minHeight as number | undefined,
                order: idx,
              };
              const colScoped = scopeDynamicStyle(`${block.id}-col-${col.id as string}`, colStyle);
              const colOverlayScoped = scopeDynamicStyle(
                `${block.id}-col-${col.id as string}-overlay`,
                columnProps.bgImage && col.overlayOpacity
                  ? {
                      position: "absolute",
                      inset: 0,
                      backgroundColor: (col.overlayColor as string) || "#000000",
                      opacity: (col.overlayOpacity as number) / 100,
                      pointerEvents: "none",
                    }
                  : undefined,
              );
              return (
                <div
                  key={col.id as string}
                  className={[spanClass, (col.cssClasses as string) || "", colScoped.className].filter(Boolean).join(" ")}
                  id={(col.cssId as string) || undefined}
                >
                  {colScoped.node}
                  {colOverlayScoped.node}
                  {colOverlayScoped.className && (
                    <div className={colOverlayScoped.className} aria-hidden="true" />
                  )}
                  <RenderGeoBlocks blocks={col.blocks as Block[]} />
                </div>
              );
            })}
      </div>
      {customCss && <style dangerouslySetInnerHTML={{ __html: customCss }} />}
      {hoverCss && <style dangerouslySetInnerHTML={{ __html: hoverCss }} />}
    </RowTag>
  );

  if (dateVisible === false) return null;
  if (gateNeeded) {
    return (
      <DisplayConditionGate
        condition={p.displayCondition ?? "always"}
        date={p.displayConditionDate}
        urlFragment={p.displayConditionUrl}
      >
        {rowElement}
      </DisplayConditionGate>
    );
  }
  return rowElement;
}

/* ── Geo Leaf Renderers ───────────────────────────────────────────────────── */

function GeoHeroRenderer({ block }: { block: Block }) {
  const { geo } = useContext(GeoDataContext);
  const p = block.props as {
    layout?: "standard" | "centered" | "banner";
    showImage?: boolean;
    showBreadcrumb?: boolean;
    showDescription?: boolean;
    imagePosition?: "after-title" | "after-description";
    heading?: string;
    subheading?: string;
    image?: string;
    bgImage?: string;
    bgColor?: string;
    textColor?: string;
    overlayColor?: string;
    overlayOpacity?: number;
  };

  const categoryTitle = geo?.category?.title ?? "Directory";
  const regionName = geo?.region?.displayName || geo?.region?.stateFull || null;
  const heading = resolveRegionHeading(p.heading, {
    regionName,
    regionUrlPart: geo?.region?.slug ?? undefined,
    categoryName: categoryTitle,
    fallback: "{{catName}}",
  });
  const descriptionHtml = p.subheading
    ? sanitizeHtml(p.subheading)
    : geo?.category?.description
      ? sanitizeHtml(geo.category.description)
      : "";
  const imageSrc = p.image || geo?.heroImage || null;
  const centered = p.layout === "centered";
  const banner = p.layout === "banner";
  const backgroundImage = banner ? p.bgImage || geo?.heroImage || null : null;
  const elementStyles = (p as Record<string, unknown>).elementStyles as ElementStyles | undefined;
  const container = elementStyles?.container?.mobile as ElementStyle | undefined;
  const hasContainerStyle = elementStyles?.container !== undefined;
  const containerStyles: React.CSSProperties = {
    color: p.textColor || undefined,
    borderWidth: container?.borderWidth,
    borderStyle: container?.borderStyle,
    borderRadius: container?.borderRadius,
  };
  if (!banner) {
    // The card look (white background, grey border) is a Tailwind class on
    // the hero div below, not a scoped declaration here: scopeDynamicStyle
    // marks every declaration !important, so the old #ffffff / #e5e7eb
    // fallbacks in this object forced that look even on templates the
    // admin had never touched, and clearing the Colour / Border fields
    // could never win. Once a container style is saved, blank fields here
    // mean no background and no border; borderStyle: "none" also stops the
    // div's border class from repainting a visible border.
    containerStyles.backgroundColor =
      container?.backgroundColor ?? (hasContainerStyle ? undefined : p.bgColor);
    containerStyles.borderColor = container?.borderColor;
    if (hasContainerStyle && !container?.borderStyle) {
      containerStyles.borderStyle = "none";
    }
  }
  const heroScoped = scopeDynamicStyle(`${block.id}-hero`, containerStyles);
  const image = p.showImage !== false && imageSrc ? (
    <figure className={`mt-5 ${centered ? "mx-auto max-w-3xl" : "max-w-3xl"}`} data-lp-el="image">
      <div className="relative aspect-[16/9] overflow-hidden rounded-lg border border-zinc-200 bg-zinc-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt={
            geo?.heroImageAlt ||
            resolveRegionHeading(null, {
              regionName,
              regionUrlPart: geo?.region?.slug ?? undefined,
              categoryName: categoryTitle,
            })
          }
          title={geo?.heroImageCaption || undefined}
          className="h-full w-full object-cover"
        />
      </div>
      {geo?.heroImageCaption && (
        <figcaption className="mt-2 text-xs text-zinc-500">{geo.heroImageCaption}</figcaption>
      )}
    </figure>
  ) : null;
  const imageAfterTitle = p.imagePosition === "after-title";

  return (
    <BlockAdvancedFrame block={block}>
      <div
        className={`relative overflow-hidden rounded-xl border ${!banner && !hasContainerStyle ? "border-zinc-200 bg-white" : ""} ${banner ? "border-transparent bg-cover bg-center" : ""} ${centered ? "text-center" : ""} ${heroScoped.className}`.trim()}
        style={{
          ...(backgroundImage ? { backgroundImage: `url("${backgroundImage.replace(/["\\]/g, "")}")` } : {}),
          ...(banner ? { color: p.textColor || "#ffffff" } : {}),
        }}
      >
        {heroScoped.node}
        {backgroundImage && (p.overlayOpacity ?? 0) > 0 && (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              backgroundColor: p.overlayColor || "#000000",
              opacity: Math.min(100, Math.max(0, p.overlayOpacity ?? 0)) / 100,
            }}
          />
        )}
        <div
          className={`relative z-10 p-6 sm:p-8 ${banner && !p.textColor ? "text-white" : ""}`}
          style={banner ? { color: p.textColor || "#ffffff" } : undefined}
        >
          {p.showBreadcrumb !== false && (
            <nav className={`mb-3 text-xs ${banner ? "text-white/80" : "text-zinc-500"} ${centered ? "text-center" : ""}`} aria-label="Breadcrumb" data-lp-el="breadcrumb">
              <Link href="/" className={banner ? "hover:text-white" : "hover:text-zinc-800"}>
                Directory
              </Link>
              {" / "}
              <Link href={`/g/${geo?.category?.slug ?? ""}/`} className={banner ? "hover:text-white" : "hover:text-zinc-800"}>
                {categoryTitle}
              </Link>
              {regionName && geo?.categoryUrl && (
                <>
                  {" / "}
                  <span className={banner ? "text-white" : "text-zinc-700"}>{regionName}</span>
                </>
              )}
            </nav>
          )}
          <h1 className={`text-3xl font-bold tracking-tight sm:text-4xl ${banner ? (p.textColor ? "" : "text-white") : "text-zinc-900"} ${centered ? "mx-auto" : ""}`} data-lp-el="heading">
            {heading}
          </h1>
          {imageAfterTitle && image}
          {p.showDescription !== false && descriptionHtml && (
            <div
              className={`prose-sm mt-3 max-w-3xl ${banner ? (p.textColor ? "" : "text-white") : "text-zinc-700"} ${centered ? "mx-auto" : ""}`}
              data-lp-el="description"
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          )}
          {!imageAfterTitle && image}
        </div>
      </div>
    </BlockAdvancedFrame>
  );
}

function GeoContentRenderer({ block }: { block: Block }) {
  const p = block.props as {
    showHeading?: boolean;
    heading?: string;
    content?: string;
    maxWidth?: number;
  };
  const html = p.content ? sanitizeHtml(p.content) : "";
  if (!html) return null;
  const widthScoped = scopeDynamicStyle(`${block.id}-content`, {
    maxWidth: p.maxWidth ? `${p.maxWidth}px` : undefined,
  });

  return (
    <BlockAdvancedFrame block={block}>
      <div className={widthScoped.className || undefined}>
        {widthScoped.node}
        {p.showHeading && p.heading && (
          <h2 className="mb-3 text-xl font-semibold text-zinc-900" data-lp-el="heading">{p.heading}</h2>
        )}
        <div className="prose-sm text-zinc-700" data-lp-el="content" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </BlockAdvancedFrame>
  );
}

function GeoBoundContentRenderer({ block }: { block: Block }) {
  const { geo } = useContext(GeoDataContext);
  const p = block.props as {
    source?: string;
    showHeading?: boolean;
    heading?: string;
    content?: string;
    maxWidth?: number;
  };
  const boundContent = geo && p.source ? resolveGeoBindingValue(geo, p.source) : null;
  const content = boundContent || p.content || "";
  const html = content ? sanitizeHtml(content) : "";
  if (!html) return null;
  const widthScoped = scopeDynamicStyle(`${block.id}-content`, {
    maxWidth: p.maxWidth ? `${p.maxWidth}px` : undefined,
  });

  return (
    <BlockAdvancedFrame block={block}>
      <div className={widthScoped.className || undefined} data-geo-content-source={p.source}>
        {widthScoped.node}
        {p.showHeading && p.heading && (
          <h2 className="mb-3 text-xl font-semibold text-zinc-900" data-lp-el="heading">{p.heading}</h2>
        )}
        <div className="prose-sm text-zinc-700" data-lp-el="content" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </BlockAdvancedFrame>
  );
}

function GeoRegionNavRenderer({ block }: { block: Block }) {
  const { states } = useContext(GeoDataContext);
  const p = block.props as { heading?: string; columns?: 2 | 3 | 4; showCount?: boolean; emptyMessage?: string };
  if (!states || states.length === 0) {
    if (!p.emptyMessage) return null;
    return (
      <BlockAdvancedFrame block={block}>
        <div className="py-4">
          <h2 className="mb-4 text-xl font-semibold text-zinc-900" data-lp-el="heading">{p.heading || "Programs by state"}</h2>
          <p className="text-sm text-zinc-500">{p.emptyMessage}</p>
        </div>
      </BlockAdvancedFrame>
    );
  }

  const colClass =
    p.columns === 2
      ? "sm:grid-cols-2"
      : p.columns === 4
        ? "sm:grid-cols-2 lg:grid-cols-4"
        : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <BlockAdvancedFrame block={block}>
      <div className="py-4">
        <h2 className="mb-4 text-xl font-semibold text-zinc-900" data-lp-el="heading">
          {p.heading || "Programs by state"}
          {p.showCount && (
            <span className="ml-2 text-sm font-normal text-zinc-500">({states.length})</span>
          )}
        </h2>
        <ul className={`grid grid-cols-1 gap-3 ${colClass}`}>
          {states.map((s) => {
            const cities = s.cities ?? [];
            return (
              <li key={s.slug}>
                <details className="rounded-lg border border-zinc-200 bg-white" data-lp-el="stateAccordion">
                  <summary
                    className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 font-medium text-zinc-800"
                    data-lp-el="stateButton"
                  >
                    <span>{s.stateFull}</span>
                    <span className="text-xs font-normal text-zinc-400">
                      {cities.length > 0
                        ? `${cities.length} ${cities.length === 1 ? "city" : "cities"}`
                        : "View"}
                    </span>
                  </summary>
                  <div className="border-t border-zinc-100 px-4 py-3">
                    <Link
                      href={s.url}
                      className="text-sm font-medium text-blue-600 hover:underline"
                      data-lp-el="link"
                    >
                      All {s.stateFull} programs ›
                    </Link>
                    {cities.length > 0 ? (
                      <ul className="mt-2 space-y-1">
                        {cities.map((city) => (
                          <li key={city.slug}>
                            <Link
                              href={city.url}
                              className="text-sm text-zinc-700 hover:text-blue-600 hover:underline"
                              data-lp-el="link"
                            >
                              {city.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-xs text-zinc-400">No city pages yet</p>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </div>
    </BlockAdvancedFrame>
  );
}

const STATES_PER_TAB = 10;
const CITY_GROUPS = [
  { label: "A - C", from: "A", to: "C" },
  { label: "D - H", from: "D", to: "H" },
  { label: "I - M", from: "I", to: "M" },
  { label: "N - R", from: "N", to: "R" },
  { label: "S - Z", from: "S", to: "Z" },
] as const;

function GeoStateDirectoryRenderer({ block }: { block: Block }) {
  const { states } = useContext(GeoDataContext);
  const p = block.props as { heading?: string; emptyMessage?: string };
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const tabId = useId();

  const sortedStates = [...(states ?? [])].sort((a, b) =>
    a.state.localeCompare(b.state) || a.stateFull.localeCompare(b.stateFull),
  );
  const groups = Array.from(
    { length: Math.ceil(sortedStates.length / STATES_PER_TAB) },
    (_, index) => sortedStates.slice(index * STATES_PER_TAB, (index + 1) * STATES_PER_TAB),
  );
  const [activeGroup, setActiveGroup] = useState(0);

  if (groups.length === 0) {
    if (!p.emptyMessage) return null;
    return (
      <BlockAdvancedFrame block={block}>
        <section className="py-4">
          <h2 className="mb-4 text-3xl font-semibold tracking-tight text-zinc-900" data-lp-el="heading">
            {p.heading || "For local resources, choose a state page below:"}
          </h2>
          <p className="text-sm text-zinc-500">{p.emptyMessage}</p>
        </section>
      </BlockAdvancedFrame>
    );
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % groups.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + groups.length) % groups.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = groups.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setActiveGroup(nextIndex);
    tabsRef.current[nextIndex]?.focus();
  }

  const currentGroup = groups[activeGroup] ?? groups[0];
  const panelId = `${tabId}-panel-${activeGroup}`;

  return (
    <BlockAdvancedFrame block={block}>
      <section className="py-4" aria-label="State pages">
        <h2 className="mb-4 border-b-4 border-zinc-300 pb-4 text-3xl font-semibold tracking-tight text-zinc-900" data-lp-el="heading">
          {p.heading || "For local resources, choose a state page below:"}
        </h2>
        <div className="overflow-hidden rounded-md border border-zinc-300 bg-white shadow-md">
          <div className="grid grid-cols-2 border-b border-zinc-300 sm:grid-cols-3 lg:grid-cols-5" role="tablist" aria-label="State groups">
            {groups.map((group, index) => {
              const label = `${group[0].state}-${group[group.length - 1].state}`;
              const selected = index === activeGroup;
              return (
                <button
                  key={label}
                  ref={(element) => { tabsRef.current[index] = element; }}
                  id={`${tabId}-tab-${index}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${tabId}-panel-${index}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveGroup(index)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={`min-h-16 border-r border-zinc-300 px-4 py-3 text-center text-lg transition ${
                    selected
                      ? "border-b-2 border-b-white bg-white text-zinc-800"
                      : "bg-slate-100 text-zinc-700 hover:bg-slate-200"
                  }`}
                  data-lp-el={selected ? "tabActive" : "tab"}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${tabId}-tab-${activeGroup}`}
            className="min-h-72 p-6 sm:p-8"
            data-lp-el="tabPanel"
          >
            <ul className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              {currentGroup.map((state) => (
                <li key={state.slug}>
                  <Link
                    href={state.url}
                    className="text-lg text-blue-600 hover:underline"
                    data-lp-el="link"
                  >
                    {state.stateFull} ({state.state})
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </BlockAdvancedFrame>
  );
}

function GeoCityDirectoryRenderer({ block }: { block: Block }) {
  const { cities, geo } = useContext(GeoDataContext);
  const p = block.props as { heading?: string; emptyMessage?: string };
  const tabsRef = useRef<Array<HTMLButtonElement | null>>([]);
  const tabId = useId();
  const stateName = geo?.region?.stateFull ?? geo?.region?.displayName ?? "";
  const heading = renderLocalizedContent(
    p.heading || `For local resources, choose a city page in {{region}}:`,
    {
      regionName: stateName,
      regionUrlPart: geo?.region?.slug ?? undefined,
      categoryName: geo?.category?.title ?? undefined,
    },
  );

  const sortedCities = [...(cities ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  const groupedCities = CITY_GROUPS.map((group) => ({
    ...group,
    cities: sortedCities.filter((city) => {
      const firstLetter = city.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").charAt(0).toUpperCase();
      return firstLetter >= group.from && firstLetter <= group.to;
    }),
  }));
  const [activeGroup, setActiveGroup] = useState(0);

  if (sortedCities.length === 0) {
    if (!p.emptyMessage) return null;
    return (
      <BlockAdvancedFrame block={block}>
        <section className="py-4">
          <h2 className="mb-4 border-b-4 border-zinc-300 pb-4 text-3xl font-semibold tracking-tight text-zinc-900" data-lp-el="heading">
            {heading}
          </h2>
          <p className="text-sm text-zinc-500">{p.emptyMessage}</p>
        </section>
      </BlockAdvancedFrame>
    );
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % groupedCities.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + groupedCities.length) % groupedCities.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = groupedCities.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    setActiveGroup(nextIndex);
    tabsRef.current[nextIndex]?.focus();
  }

  const currentGroup = groupedCities[activeGroup] ?? groupedCities[0];
  const panelId = `${tabId}-panel-${activeGroup}`;
  const stateCode = geo?.region?.state;

  return (
    <BlockAdvancedFrame block={block}>
      <section className="py-4" aria-label="City pages">
        <h2 className="mb-4 border-b-4 border-zinc-300 pb-4 text-3xl font-semibold tracking-tight text-zinc-900" data-lp-el="heading">
          {heading}
        </h2>
        <div className="overflow-hidden rounded-md border border-zinc-300 bg-white shadow-md">
          <div className="grid grid-cols-2 border-b border-zinc-300 sm:grid-cols-3 lg:grid-cols-5" role="tablist" aria-label="City groups">
            {groupedCities.map((group, index) => {
              const selected = index === activeGroup;
              return (
                <button
                  key={group.label}
                  ref={(element) => { tabsRef.current[index] = element; }}
                  id={`${tabId}-tab-${index}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`${tabId}-panel-${index}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveGroup(index)}
                  onKeyDown={(event) => onTabKeyDown(event, index)}
                  className={`min-h-16 border-r border-zinc-300 px-4 py-3 text-center text-lg transition ${
                    selected
                      ? "border-b-2 border-b-white bg-white text-zinc-800"
                      : "bg-slate-100 text-zinc-700 hover:bg-slate-200"
                  }`}
                  data-lp-el={selected ? "tabActive" : "tab"}
                >
                  {group.label}
                </button>
              );
            })}
          </div>
          <div
            id={panelId}
            role="tabpanel"
            aria-labelledby={`${tabId}-tab-${activeGroup}`}
            className="min-h-72 p-6 sm:p-8"
            data-lp-el="tabPanel"
          >
            <ul className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              {currentGroup.cities.map((city) => (
                <li key={city.slug}>
                  <Link
                    href={city.url}
                    className="text-lg text-blue-600 hover:underline"
                    data-lp-el="link"
                  >
                    {city.name}{stateCode ? `, ${stateCode}` : ""}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </BlockAdvancedFrame>
  );
}

function GeoListingCard({ listing }: { listing: GeoTemplateListing }) {
  return (
    <a
      href={listing.href}
      className="flex h-full flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white transition hover:border-zinc-300 hover:shadow-sm"
      data-lp-el="card"
    >
      {listing.image && (
        <div className="relative aspect-[16/9] bg-zinc-100" data-lp-el="image">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={listing.image} alt={listing.title} className="h-full w-full object-cover" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-sm font-semibold text-zinc-900">{listing.title}</h3>
        {(listing.city || listing.state) && (
          <p className="mt-1 text-xs text-zinc-500">
            {[listing.city, listing.state].filter(Boolean).join(", ")}
          </p>
        )}
        {listing.summary && (
          <p className="mt-2 line-clamp-3 text-xs text-zinc-600">{listing.summary}</p>
        )}
      </div>
    </a>
  );
}

function GeoListingsRenderer({ block }: { block: Block }) {
  const { listings, listingsSlot, geo } = useContext(GeoDataContext);
  const p = block.props as {
    heading?: string;
    limit?: number;
    columnsDesktop?: 1 | 2 | 3;
    showDescription?: boolean;
    showCount?: boolean;
    emptyMessage?: string;
  };
  // Region pages supply their own full-featured listings UI (filter bar,
  // rich cards, pagination) — render it in place of the built-in grid.
  if (listingsSlot) {
    return <BlockAdvancedFrame block={block}>{listingsSlot}</BlockAdvancedFrame>;
  }
  const items = (listings ?? []).slice(0, p.limit ?? 9);
  if (items.length === 0) {
    if (!p.emptyMessage) return null;
    return (
      <BlockAdvancedFrame block={block}>
        <div className="py-4">
          <p className="rounded-lg border border-dashed border-zinc-300 bg-zinc-50 px-4 py-6 text-sm text-zinc-500">
            {p.emptyMessage}
          </p>
        </div>
      </BlockAdvancedFrame>
    );
  }

  const total = geo?.listingsCount;
  const showCount = p.showCount && total !== undefined && total !== null;
  const showHeading = Boolean(p.heading) || showCount;

  const colClass =
    p.columnsDesktop === 1
      ? "sm:grid-cols-1"
      : p.columnsDesktop === 2
        ? "sm:grid-cols-2"
        : "sm:grid-cols-2 lg:grid-cols-3";

  return (
    <BlockAdvancedFrame block={block}>
      <div className="py-4">
        {showHeading && (
          <h2 className="mb-4 text-xl font-semibold text-zinc-900" data-lp-el="heading">
            {p.heading || "Listings"}
            {showCount && (
              <span className="ml-2 text-sm font-normal text-zinc-500">({total})</span>
            )}
          </h2>
        )}
        <div className={`grid grid-cols-1 gap-4 ${colClass}`} data-lp-el="grid">
          {items.map((listing) => (
            <GeoListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </div>
    </BlockAdvancedFrame>
  );
}

function GeoFaqRenderer({ block }: { block: Block }) {
  const { faq } = useContext(GeoDataContext);
  const p = block.props as { heading?: string };
  if (!faq || faq.length === 0) return null;

  return (
    <BlockAdvancedFrame block={block}>
      <section className="py-4" aria-label="Frequently asked questions">
        <h2 className="mb-4 text-xl font-semibold text-zinc-900" data-lp-el="heading">
          {p.heading || "Frequently asked questions"}
        </h2>
        <dl className="space-y-4">
          {faq.map((f) => (
            <div key={f.q} className="rounded-lg border border-zinc-200 bg-white p-4" data-lp-el="item">
              <dt className="font-medium text-zinc-900">{f.q}</dt>
              <dd
                className="prose-sm mt-1 text-sm text-zinc-600"
                dangerouslySetInnerHTML={{ __html: f.a }}
              />
            </div>
          ))}
        </dl>
      </section>
    </BlockAdvancedFrame>
  );
}

/* ── City chips ("Cities in {state}") — legacy region-page pill links ─────── */

function GeoRegionChipsRenderer({ block }: { block: Block }) {
  const { cities, geo } = useContext(GeoDataContext);
  const p = block.props as { heading?: string; showHeading?: boolean };
  if (!cities || cities.length === 0) return null;

  const regionName = geo?.region?.displayName || geo?.region?.stateFull || null;
  const heading = renderLocalizedContent(
    p.heading || (regionName ? `Cities in ${regionName}` : "Nearby cities"),
    {
      regionName,
      regionUrlPart: geo?.region?.slug ?? undefined,
      categoryName: geo?.category?.title ?? undefined,
    },
  );

  return (
    <BlockAdvancedFrame block={block}>
      <div className="mt-8">
        {p.showHeading !== false && (
          <h2 className="text-lg font-semibold text-zinc-900" data-lp-el="heading">{heading}</h2>
        )}
        <ul className="mt-3 flex flex-wrap gap-2">
          {cities.map((c) => (
            <li key={c.slug}>
              <Link
                href={c.url}
                className="inline-block rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-700 hover:border-zinc-300"
                data-lp-el="chip"
              >
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </BlockAdvancedFrame>
  );
}

/* ── Filter bar — legacy region sort/tier/rating selects (region pages) ───── */

function GeoFilterBarRenderer({ block }: { block: Block }) {
  const { geo } = useContext(GeoDataContext);
  const searchParams = useSearchParams();
  const categorySlug = geo?.category?.slug;
  const regionSlug = geo?.region?.slug;
  if (!categorySlug || !regionSlug) return null;

  return (
    <BlockAdvancedFrame block={block}>
      <div data-lp-el="control">
        <RegionFilterBar
          categorySlug={categorySlug}
          regionSlug={regionSlug}
          currentSort={searchParams.get("sort") ?? "featured"}
          currentTier={searchParams.get("tier") ?? ""}
          currentRating={searchParams.get("rating") ?? ""}
        />
      </div>
    </BlockAdvancedFrame>
  );
}

function GeoSidebarWidgetView({ widget }: { widget: GeoSidebarWidget }) {
  const { states = [], listings = [], faq = [], topics = [] } = useContext(GeoDataContext);

  let body: React.ReactNode = null;
  if (widget.type === "states") {
    const items = states.slice(0, widget.limit ?? 12);
    body = items.length ? (
      <ul className="space-y-1.5">
        {items.map((s) => (
          <li key={s.slug}>
            <Link href={s.url} className="text-sm text-zinc-700 hover:text-amber-700 hover:underline">
              {s.stateFull}
            </Link>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-xs text-zinc-400">No state guides yet.</p>
    );
  } else if (widget.type === "listings") {
    const items = listings.slice(0, widget.limit ?? 5);
    body = items.length ? (
      <ul className="space-y-2">
        {items.map((listing) => (
          <li key={listing.id}>
            <a href={listing.href} className="block text-sm font-medium text-zinc-800 hover:text-amber-700">
              {listing.title}
            </a>
            {(listing.city || listing.state) && (
              <span className="block text-xs text-zinc-500">
                {[listing.city, listing.state].filter(Boolean).join(", ")}
              </span>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-xs text-zinc-400">No listings yet.</p>
    );
  } else if (widget.type === "faq") {
    const items = faq.slice(0, widget.limit ?? 5);
    body = items.length ? (
      <ul className="space-y-3">
        {items.map((f) => (
          <li key={f.q}>
            <p className="text-sm font-medium text-zinc-800">{f.q}</p>
            <p className="mt-0.5 line-clamp-3 text-xs text-zinc-600">{f.a.replace(/<[^>]+>/g, "")}</p>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-xs text-zinc-400">No FAQs yet.</p>
    );
  } else if (widget.type === "topics") {
    const items = topics.slice(0, widget.limit ?? 8);
    body = items.length ? (
      <ul className="space-y-1.5">
        {items.map((t) => (
          <li key={t.slug}>
            <Link href={t.url} className="text-sm text-zinc-700 hover:text-amber-700 hover:underline">
              {t.title}
            </Link>
          </li>
        ))}
      </ul>
    ) : (
      <p className="text-xs text-zinc-400">No related topics yet.</p>
    );
  } else {
    body = (
      <div
        className="prose-sm text-sm text-zinc-700"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(widget.content ?? "") }}
      />
    );
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4" data-lp-el="widget">
      {widget.heading && (
        <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-zinc-500" data-lp-el="widgetHeading">
          {widget.heading}
        </h3>
      )}
      {body}
    </div>
  );
}

function GeoSidebarRenderer({ block }: { block: Block }) {
  const p = block.props as { widgets?: GeoSidebarWidget[] };
  const widgets = p.widgets ?? [];
  if (widgets.length === 0) return null;

  return (
    <BlockAdvancedFrame block={block}>
      <aside className="space-y-4">
        {widgets.map((widget, index) => (
          <GeoSidebarWidgetView key={`${widget.type}-${index}`} widget={widget} />
        ))}
      </aside>
    </BlockAdvancedFrame>
  );
}

/* ── Geo Category Author — shows the authoring user on single pages ─────────── */

function GeoCategoryAuthorRenderer({ block }: { block: Block }) {
  const { geo } = useContext(GeoDataContext);
  const p = block.props as { heading?: string; label?: string };
  const author = geo?.category?.author ?? null;
  const authorUrl = geo?.category?.authorUrl ?? null;
  if (!author) return null;

  return (
    <BlockAdvancedFrame block={block}>
      <section className="py-4" aria-label="Article author" data-lp-el="author">
        {p.heading && (
          <h2 className="mb-2 text-sm font-semibold text-zinc-900 uppercase tracking-wider" data-lp-el="heading">
            {p.heading}
          </h2>
        )}
        <p className="mb-1 text-sm font-medium text-zinc-900" data-lp-el="name">
          {p.label ? `${p.label}: ` : ""}{author}
        </p>
        {authorUrl && (
          <a
            href={authorUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-zinc-600 hover:text-zinc-900 underline underline-offset-4"
            data-lp-el="url"
          >
            View profile →
          </a>
        )}
      </section>
    </BlockAdvancedFrame>
  );
}

/* ── Block Dispatch ───────────────────────────────────────────────────────── */

const GEO_BLOCK_RENDERERS: Record<string, (props: { block: Block }) => React.ReactNode> = {
  geoHero: GeoHeroRenderer,
  geoContent: GeoContentRenderer,
  geoBoundContent: GeoBoundContentRenderer,
  geoRegionNav: GeoRegionNavRenderer,
  geoStateDirectory: GeoStateDirectoryRenderer,
  geoCityDirectory: GeoCityDirectoryRenderer,
  geoListings: GeoListingsRenderer,
  geoFaq: GeoFaqRenderer,
  geoSidebar: GeoSidebarRenderer,
  geoCategoryAuthor: GeoCategoryAuthorRenderer,
  geoRegionChips: GeoRegionChipsRenderer,
  // useSearchParams() requires a Suspense boundary during static prerender of
  // the /g/* pages; fall back to a null shell until the client hydrates.
  geoFilterBar: ({ block }) => (
    <Suspense fallback={null}>
      <GeoFilterBarRenderer block={block} />
    </Suspense>
  ),
};

function RenderGeoBlocks({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((block) => <GeoBlockRenderer key={block.id} block={block} />)}</>;
}

/**
 * Resolve geo bindings for a block and render it: containers and geo blocks
 * render here, standard blocks delegate to the shared blog template renderer
 * (whose article bindings resolve to static fallbacks when no article is set).
 */
export function GeoBlockRenderer({ block: sourceBlock }: { block: Block }) {
  const { geo, pageKind } = useContext(GeoDataContext);
  const sourceProps = sourceBlock.props as { showOn?: string; visible?: boolean };
  if (sourceProps.showOn && sourceProps.showOn !== "all" && sourceProps.showOn !== pageKind) {
    return null;
  }
  if (String(sourceBlock.type) === "geoSidebar" && sourceProps.visible === false) {
    return null;
  }
  const block = resolveGeoBlockBindings(sourceBlock, geo);

  if (isRowBlock(block)) {
    return styleScope(block, <GeoRowRenderer block={block} />);
  }

  if (isSectionBlock(block)) {
    const p = block.props as Record<string, unknown> & { rows: Block[] };

    const bgStyle = getBackgroundStyle({
      bgType: p.bgType as string,
      bgColor: p.bgColor as string | undefined,
      bgImage: p.bgImage as string | undefined,
      bgSize: p.bgSize as string | undefined,
      bgPosition: p.bgPosition as string | undefined,
      bgRepeat: p.bgRepeat as string | undefined,
      bgGradientStart: p.bgGradientStart as string | undefined,
      bgGradientEnd: p.bgGradientEnd as string | undefined,
      bgGradientAngle: p.bgGradientAngle as number | undefined,
    });

    const outerStyle: React.CSSProperties = {
      width: "100%",
      ...bgStyle,
      color: p.textColor as string | undefined,
      borderStyle: p.borderStyle !== "none" ? (p.borderStyle as string) : undefined,
      borderWidth: p.borderWidth as number | undefined,
      borderColor: p.borderColor as string | undefined,
      borderRadius: p.borderRadius as number | undefined,
      boxShadow: p.boxShadow as string | undefined,
      marginTop: (p.margin as { top?: number })?.top,
      marginRight: (p.margin as { right?: number })?.right,
      marginBottom: (p.margin as { bottom?: number })?.bottom,
      marginLeft: (p.margin as { left?: number })?.left,
      paddingTop: (p.padding as { top?: number })?.top ?? (p.paddingTop as number | undefined),
      paddingRight: (p.padding as { right?: number })?.right,
      paddingBottom: (p.padding as { bottom?: number })?.bottom ?? (p.paddingBottom as number | undefined),
      paddingLeft: (p.padding as { left?: number })?.left,
      zIndex: (p.zindex as number) || undefined,
      position: "relative",
      overflow: p.overflow && p.overflow !== "default" ? (p.overflow as string) : undefined,
      ...getStickyStyle(p.sticky as string),
      ...getAdvancedPositionStyle(p.position as string),
      ...getGridItemStyle(p.gridColumnSpan as number, p.gridRowSpan as number),
      ...(buildTransformCss(p) ? { transform: buildTransformCss(p) } : {}),
      ...getMaskStyle(p.mask as boolean),
      ...(hasAdvancedHover(p) ? getAdvancedHoverTransition() : {}),
    };

    const heightStyle = getHeightStyle(p.height as string, p.minHeight as number);
    if (heightStyle) Object.assign(outerStyle, heightStyle);

    const animClass = getEntranceAnimationClass(p.entranceAnimation as string);
    const visClass = getVisibilityClasses({
      hideOnDesktop: p.hideOnDesktop as boolean,
      hideOnTablet: p.hideOnTablet as boolean,
      hideOnMobile: p.hideOnMobile as boolean,
    });
    const showOnClasses = [
      p.showOnDesktop === false ? "pb-hide-desktop" : "",
      p.showOnTablet === false ? "pb-hide-tablet" : "",
      p.showOnMobile === false ? "pb-hide-mobile" : "",
    ].filter(Boolean).join(" ");
    const sectionClasses = ["pb-section", animClass, visClass, showOnClasses, p.cssClasses as string]
      .filter(Boolean)
      .join(" ");

    const SectionTag = resolveTag(p.htmlTag as string, "div");
    const sectionScoped = scopeDynamicStyle(`${block.id}-section`, outerStyle);

    const innerStyle: React.CSSProperties = {
      width: "100%",
      maxWidth: p.width === "boxed" ? `${(p.maxWidth as number) || 1200}px` : "100%",
      margin: p.width === "boxed" ? "0 auto" : undefined,
      display: "flex",
      flexDirection: p.direction === "row" ? "row" : "column",
      justifyContent: p.justifyContent as React.CSSProperties["justifyContent"],
      alignItems: p.alignItems as React.CSSProperties["alignItems"],
      columnGap: p.gapCol as number,
      rowGap: p.gapRow as number,
      flexWrap: p.wrap === "wrap" ? "wrap" : undefined,
      ...getVerticalAlignStyle(p.verticalAlign as string, p.direction === "row" ? "row" : "column"),
      ...getTypographyScopeStyle({
        headingColor: p.headingColor as string,
        textColor: p.textColor as string,
        linkColor: p.linkColor as string,
        linkHoverColor: p.linkHoverColor as string,
        textAlign: p.textAlign as string,
      }),
    };
    const innerScoped = scopeDynamicStyle(`${block.id}-section-inner`, innerStyle);

    const customCss = scopeCustomCss(p.customCss as string, block.id);
    const hoverCss = hasAdvancedHover(p) ? buildAdvancedHoverCss(block.id, p) : "";
    const sectionAttrs = {
      ...parseCustomAttributes(p.customAttributes as string),
      ...getCacheAttribute(p.cacheSetting as string),
    };
    const dateVisible = isDateConditionVisible(p.displayCondition as string, p.displayConditionDate as string);
    const gateNeeded = needsClientGate(p.displayCondition as string);

    const sectionElement = (
      // eslint-disable-next-line react-hooks/static-components -- resolveTag is a module-level TAG_MAP lookup, not created during render
      <SectionTag id={(p.cssId as string) || undefined} className={[sectionClasses, sectionScoped.className].filter(Boolean).join(" ") || undefined} {...sectionAttrs}>
        {sectionScoped.node}
        {renderOverlay({ overlayColor: p.overlayColor as string, overlayOpacity: p.overlayOpacity as number })}
        {renderShapeDivider("top", p.shapeDividerTop as string, p.shapeDividerTopColor as string, p.shapeDividerTopWidth as number, p.shapeDividerTopHeight as number)}
        {renderShapeDivider("bottom", p.shapeDividerBottom as string, p.shapeDividerBottomColor as string, p.shapeDividerBottomWidth as number, p.shapeDividerBottomHeight as number)}
        <div className={innerScoped.className || undefined}>
          {innerScoped.node}
          <RenderGeoBlocks blocks={p.rows as Block[]} />
        </div>
        {customCss && <style dangerouslySetInnerHTML={{ __html: customCss }} />}
        {hoverCss && <style dangerouslySetInnerHTML={{ __html: hoverCss }} />}
      </SectionTag>
    );

    if (dateVisible === false) return null;
    if (gateNeeded) {
      return (
        <DisplayConditionGate
          condition={(p.displayCondition as string) ?? "always"}
          date={p.displayConditionDate as string}
          urlFragment={p.displayConditionUrl as string}
        >
          {sectionElement}
        </DisplayConditionGate>
      );
    }
    return sectionElement;
  }

  const Renderer = GEO_BLOCK_RENDERERS[block.type];
  if (Renderer) {
    return styleScope(block, <Renderer block={block} />);
  }

  // Standard blocks share the blog template renderer implementation.
  return <BlogTemplateBlockRenderer block={block} />;
}

/* ── Default Export (for site integration) ─────────────────────────────────── */

export default function GeoCategoryTemplateRenderer({
  blocks,
  containerSettings,
  geo,
  states,
  topics,
  faq,
  listings,
  cities,
  listingsSlot,
  viewport,
}: {
  blocks: Block[];
  containerSettings?: ContainerSettings;
  geo?: GeoBindingData | null;
  states?: GeoStateLink[];
  topics?: GeoTopicLink[];
  faq?: GeoFaqItem[];
  listings?: GeoTemplateListing[];
  cities?: GeoCityLink[];
  listingsSlot?: React.ReactNode;
  viewport?: "desktop" | "tablet" | "mobile";
}) {
  const outerStyle: React.CSSProperties = {
    width: "100%",
  };

  const regionCtx: RegionContext = geo
    ? {
        regionName: geo.region?.displayName ?? geo.region?.stateFull ?? null,
        regionUrlPart: geo.region?.url ?? undefined,
        categoryName: geo.category?.title ?? undefined,
      }
    : {};

  if (containerSettings) {
    outerStyle.backgroundColor = containerSettings.bgColor;
    outerStyle.backgroundImage = containerSettings.bgImage ? `url(${containerSettings.bgImage})` : undefined;
    outerStyle.backgroundPosition = containerSettings.bgImage ? (containerSettings.bgPosition || "center center") : undefined;
    outerStyle.backgroundSize = containerSettings.bgImage ? (containerSettings.bgSize || "cover") : undefined;
    outerStyle.backgroundRepeat = containerSettings.bgImage ? (containerSettings.bgRepeat || "no-repeat") : undefined;
    outerStyle.borderStyle = containerSettings.borderStyle !== "none" ? containerSettings.borderStyle : undefined;
    outerStyle.borderWidth = containerSettings.borderWidth;
    outerStyle.borderColor = containerSettings.borderColor;
    outerStyle.borderRadius = containerSettings.borderRadius;
    outerStyle.marginTop = containerSettings.margin.top;
    outerStyle.marginRight = containerSettings.margin.right;
    outerStyle.marginBottom = containerSettings.margin.bottom;
    outerStyle.marginLeft = containerSettings.margin.left;
    outerStyle.paddingTop = containerSettings.padding.top;
    outerStyle.paddingRight = containerSettings.padding.right;
    outerStyle.paddingBottom = containerSettings.padding.bottom;
    outerStyle.paddingLeft = containerSettings.padding.left;
    outerStyle.position = "relative";
    outerStyle.overflow = "hidden";
  }

  const innerStyle: React.CSSProperties = {};
  if (containerSettings) {
    innerStyle.width = "100%";
    innerStyle.maxWidth = containerSettings.width === "boxed" ? `${containerSettings.maxWidth || 1200}px` : "100%";
    innerStyle.margin = containerSettings.width === "boxed" ? "0 auto" : undefined;
    innerStyle.minHeight = containerSettings.minHeight || undefined;
    innerStyle.zIndex = containerSettings.zindex || undefined;
  }
  const outerScoped = scopeDynamicStyle("geo-container-outer", outerStyle);
  const innerScoped = scopeDynamicStyle("geo-container-inner", { ...innerStyle, position: "relative", zIndex: 1 });
  const overlayScoped = scopeDynamicStyle("geo-container-overlay",
    containerSettings?.bgImage && containerSettings.overlayOpacity
      ? {
          position: "absolute",
          inset: 0,
          backgroundColor: containerSettings.overlayColor || "#000000",
          opacity: containerSettings.overlayOpacity / 100,
          pointerEvents: "none",
        }
      : undefined,
  );

  return (
    <GeoDataContext.Provider
      value={{
        geo,
        pageKind: geo?.pageKind ?? (geo?.region ? (geo.region.city ? "city" : "state") : "parent"),
        states,
        topics,
        faq,
        listings,
        cities,
        listingsSlot,
        viewport,
      }}
    >
      <SliderRegionProvider value={regionCtx}>
        <div className={outerScoped.className || undefined}>
          {outerScoped.node}
          {overlayScoped.node}
          {overlayScoped.className ? (
            <div className={overlayScoped.className} aria-hidden="true" />
          ) : null}
          <div className={innerScoped.className || undefined}>
            {innerScoped.node}
            <RenderGeoBlocks blocks={blocks} />
          </div>
        </div>
      </SliderRegionProvider>
    </GeoDataContext.Provider>
  );
}
