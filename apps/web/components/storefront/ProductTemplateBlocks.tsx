"use client";

import { useState } from "react";
import type { ComponentType, ElementType, ReactNode } from "react";
import type { Block, StyleBreakpoints } from "@/lib/page-builder/types";
import type { ElementStyles } from "@/lib/page-builder/element-style";
import { elementStylesNode, renderElementStyles } from "@/lib/page-builder/element-style";
import { renderStyleGuide, styleScopeClass } from "@/lib/page-builder/style";
import { sanitizeHtml } from "@/lib/style-guide";
import type { RegionContext } from "@/lib/localization/render";
import { formatMoney } from "@/modules/ecommerce/currency";
import { getStockLabel } from "@/modules/ecommerce/product-display";
import { BlockAdvancedFrame } from "@/components/admin/page-builder/advanced-ui";
import { getSectionPaddingStyle, type SpacingValue } from "@/components/admin/page-builder/renderHelpers";
import ProductGallery from "./ProductGallery";
import ProductPurchase from "./ProductPurchase";
import ProductBadges from "./ProductBadges";
import ProductBreadcrumbs from "./ProductBreadcrumbs";
import ProductVariantSelector from "./ProductVariantSelector";
import ProductTypePanel from "./ProductTypePanel";
import ProductReviews from "./ProductReviews";
import ProductRelations from "./ProductRelations";
import StickyPurchaseBar from "./StickyPurchaseBar";
import { useProductTemplateContext } from "./ProductTemplateContext";
import { productBlockSettingValue } from "@/lib/product-template/serialization";

/** Wrap product block markup so Style-tab element styles and typography apply. */
function ProductBlockStyleScope({ block, children }: { block: Block; children: ReactNode }) {
  const props = block.props as { style?: StyleBreakpoints; elementStyles?: ElementStyles };
  const css = renderStyleGuide(block.id, props.style);
  const elementCss = renderElementStyles(block.id, props.elementStyles);
  if (!css && !elementCss) return <>{children}</>;
  return (
    <>
      {css ? <style>{css}</style> : null}
      {elementStylesNode(block.id, props.elementStyles)}
      <div className={styleScopeClass(block.id)}>{children}</div>
    </>
  );
}

/**
 * Shared product block shell. Applies Advanced-tab frame settings (margin,
 * position, responsive hide…), Style-tab element/typography styles, and the
 * legacy background/text/padding props.
 */
function ProductBlockSection({
  block,
  className = "px-0 py-0",
  style: customStyle,
  children,
}: {
  block: Block;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  const props = block.props as {
    bgColor?: string;
    textColor?: string;
    padding?: number | SpacingValue;
  };
  const padding = props.padding;
  const hasAdvancedPadding = typeof padding === "object" && padding !== null;
  const paddingStyle =
    hasAdvancedPadding
      ? getSectionPaddingStyle(padding as SpacingValue)
      : padding === undefined
        ? {}
        : { padding: `${padding}px` };
  // Advanced padding is applied on the inner section so it overrides the
  // default Tailwind padding. Strip it from the outer frame to avoid doubling.
  const frameBlock = hasAdvancedPadding
    ? { ...block, props: { ...block.props, padding: undefined } }
    : block;
  return (
    <BlockAdvancedFrame block={frameBlock}>
      <ProductBlockStyleScope block={block}>
        <section
          className={className}
          style={{
            backgroundColor: props.bgColor || undefined,
            color: props.textColor || undefined,
            ...paddingStyle,
            ...customStyle,
          }}
        >
          {children}
        </section>
      </ProductBlockStyleScope>
    </BlockAdvancedFrame>
  );
}

function ProductTitleBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  const props = block.props as Record<string, unknown>;
  const level = Number(props.level) || 1;
  const Tag = (`h${Math.min(6, Math.max(1, level))}`) as ElementType;
  const title = typeof props.text === "string" && props.text.trim() ? props.text : context.product.name;
  const showSku = productBlockSettingValue(block, "showSku") !== false;
  const showRating = productBlockSettingValue(block, "showRating") !== false;
  // Apply typography styles from block props
  const titleStyle: Record<string, unknown> = {};
  if (props.textColor) titleStyle.color = props.textColor;
  if (props.fontFamily) titleStyle.fontFamily = props.fontFamily;
  if (props.fontSize) titleStyle.fontSize = `${props.fontSize}px`;
  if (props.fontWeight) titleStyle.fontWeight = props.fontWeight;
  return (
    <ProductBlockSection block={block} style={titleStyle}>
      <Tag style={titleStyle} className="font-bold tracking-tight" data-lp-el="title">
        {title}
      </Tag>
      {showSku && context.product.sku && (
        <p className="text-sm text-zinc-500 mt-1" data-lp-el="sku">SKU: {context.product.sku}</p>
      )}
      {showRating && context.product.averageRating && context.product.reviewCount !== undefined && (
        <div className="mt-2 text-sm text-zinc-600">
          <span>{context.product.averageRating?.toFixed(1) ?? "0"}</span>
          {context.product.reviewCount !== undefined && (
            <span>{context.product.reviewCount} {context.product.reviewCount === 1 ? "review" : "reviews"}</span>
          )}
        </div>
      )}
    </ProductBlockSection>
  );
}

function ProductPriceBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  const { product } = context;
  const props = block.props as Record<string, unknown>;
  const regularPrice = (props.selectedVariant as { regularPrice?: number } | undefined)?.regularPrice ?? product.regularPrice;
  const content = props.content;
  // Apply price styling from block props
  const priceStyle: Record<string, unknown> = {};
  if (props.textColor) priceStyle.color = props.textColor;
  if (props.fontSize) priceStyle.fontSize = `${props.fontSize}px`;
  if (props.fontWeight) priceStyle.fontWeight = props.fontWeight;
  const showRegularPrice = productBlockSettingValue(block, "showRegularPrice") !== false;
  const showSaleBadge = productBlockSettingValue(block, "showSaleBadge") !== false;
  const showTaxNote = productBlockSettingValue(block, "showTaxNote") !== false;
  return (
    <ProductBlockSection block={block}>
      {typeof content === "string" && content.trim() ? (
        <div
          className="pdp-price"
          data-lp-el="price"
          style={priceStyle}
          dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
        />
      ) : (
        <div className="pdp-price-row" data-lp-el="price" style={priceStyle}>
          {showRegularPrice && (
            <span className="pdp-price">{formatMoney(context.price)}</span>
          )}
          {context.onSale && (
            <span className="pdp-compare-price">{formatMoney(regularPrice)}</span>
          )}
          {showSaleBadge && context.onSale && (
            <span className="pdp-sale-badge">Sale</span>
          )}
          {showTaxNote && product.taxStatus && product.taxStatus !== "NONE" && (
            <p className="mt-1 text-xs text-zinc-600" data-lp-el="tax-note">Tax status: {product.taxStatus}</p>
          )}
        </div>
      )}
    </ProductBlockSection>
  );
}

function ProductGalleryBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  const showThumbnails = productBlockSettingValue(block, "showThumbnails") !== false;
  const showCounter = productBlockSettingValue(block, "showCounter") !== false;
  const aspect = productBlockSettingValue(block, "aspect");
  const props = block.props as Record<string, unknown>;
  const galleryStyle: Record<string, unknown> = {};
  if (props.textColor) galleryStyle.color = props.textColor;
  return (
    <ProductBlockSection block={block} style={galleryStyle}>
      <ProductGallery
        images={context.product.images}
        productName={context.product.name}
        activeAssetId={context.selectedVariant?.imageAssetId}
        showThumbnails={showThumbnails}
        showCounter={showCounter}
        aspect={typeof aspect === "string" ? aspect : undefined}
      />
    </ProductBlockSection>
  );
}

function ProductShortDescriptionBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context?.product.shortDescription) return null;
  const props = block.props as Record<string, unknown>;
  const textStyle: Record<string, unknown> = {};
  if (props.textColor) textStyle.color = props.textColor;
  if (props.fontSize) textStyle.fontSize = `${props.fontSize}px`;
  return (
    <ProductBlockSection block={block} style={textStyle}>
      <p className="text-zinc-600" data-lp-el="text" style={textStyle}>{context.product.shortDescription}</p>
    </ProductBlockSection>
  );
}

function ProductDescriptionBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context?.product.description) return null;
  return (
    <ProductBlockSection block={block}>
      <div
        className="prose prose-zinc max-w-none" style={{ color: (block.props as Record<string, unknown>).textColor as string || undefined }}
        data-lp-el="content"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(context.product.description) }}
      />
    </ProductBlockSection>
  );
}

function ProductSkuBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  const props = block.props as Record<string, unknown>;
  const textStyle: Record<string, unknown> = {};
  if (props.textColor) textStyle.color = props.textColor;
  if (props.fontSize) textStyle.fontSize = `${props.fontSize}px`;
  return (
    <ProductBlockSection block={block} style={textStyle}>
      <p className="text-sm text-zinc-500" data-lp-el="text" style={textStyle}>SKU: {context.product.sku || "—"}</p>
    </ProductBlockSection>
  );
}

function ProductStockBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  const props = block.props as Record<string, unknown>;
  const textStyle: Record<string, unknown> = {};
  if (props.textColor) textStyle.color = props.textColor;
  if (props.fontSize) textStyle.fontSize = `${props.fontSize}px`;
  return (
    <ProductBlockSection block={block} style={textStyle}>
      <p className="pdp-stock-label" data-lp-el="text" style={textStyle}>
        {getStockLabel(
          context.stockStatus,
          context.manageStock,
          context.stockQuantity,
          context.backorders,
          context.lowStockAmount,
        )}
      </p>
    </ProductBlockSection>
  );
}

function ProductSpecificationsBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  const { product } = context;
  const props = block.props as Record<string, unknown>;
  const fields = [
    ...(product.sku ? [{ label: "SKU", value: product.sku }] : []),
    ...(product.weight !== null ? [{ label: "Weight", value: `${product.weight} kg` }] : []),
    ...(product.length !== null || product.width !== null || product.height !== null
      ? [{
          label: "Dimensions",
          value: [
            product.length !== null ? `${product.length} cm` : null,
            product.width !== null ? `${product.width} cm` : null,
            product.height !== null ? `${product.height} cm` : null,
          ].filter(Boolean).join(" × "),
        }]
      : []),
    ...product.attributes.map((attribute) => ({ label: attribute.name, value: attribute.value })),
    ...product.customFields.map((field) => ({
      label: field.group ? `${field.group}: ${field.label}` : field.label,
      value: field.value,
    })),
  ];
  if (fields.length === 0) return null;
  const labelStyle: Record<string, unknown> = {};
  const valueStyle: Record<string, unknown> = {};
  if (props.textColor) {
    labelStyle.color = props.textColor;
    valueStyle.color = props.textColor;
  }
  if (props.fontSize) {
    labelStyle.fontSize = `${props.fontSize}px`;
    valueStyle.fontSize = `${props.fontSize}px`;
  }
  return (
    <ProductBlockSection block={block} style={labelStyle}>
      <dl className="divide-y divide-zinc-200 rounded-lg border border-zinc-200">
        {fields.map((field) => (
          <div key={field.label} className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(10rem,1fr)_2fr] sm:gap-6" data-lp-el="item">
            <dt className="text-sm font-medium text-zinc-700" data-lp-el="label" style={labelStyle}>{field.label}</dt>
            <dd className="whitespace-pre-wrap text-sm text-zinc-600" data-lp-el="value" style={valueStyle}>{field.value}</dd>
          </div>
        ))}
      </dl>
    </ProductBlockSection>
  );
}

function ProductPurchaseBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  if (!context.interactive) {
    return (
      <ProductBlockSection block={block}>
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5">
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">Purchase options preview</p>
          {context.gateways.map((gateway) => (
            <p key={gateway.id} className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700">
              {gateway.name}
            </p>
          ))}
          {context.gateways.length === 0 && (
            <p className="text-sm text-amber-700">No payment gateways are enabled.</p>
          )}
          <button type="button" disabled className="w-full rounded-lg bg-zinc-900 px-4 py-3 text-sm font-semibold text-white opacity-70">
            Buy now
          </button>
        </div>
      </ProductBlockSection>
    );
  }
  return (
    <ProductBlockSection block={block}>
      <div id="product-purchase">
        <ProductPurchase productId={context.product.id} gateways={context.gateways} />
      </div>
    </ProductBlockSection>
  );
}

function ProductTabsBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  const [activeTab, setActiveTab] = useState(0);
  if (!context) return null;
  const props = block.props as { tabs?: Array<{ id: string; label: string; binding?: string; content?: string }> };
  const tabs = props.tabs ?? [];
  if (tabs.length === 0) return null;
  const activeIndex = Math.min(activeTab, tabs.length - 1);
  const active = tabs[activeIndex];
  const value = active.binding
    ? context.resolveBinding(context.product, active.binding)
    : active.content || "";
  const isDescription = active.binding === "description";

  const headingStyle: Record<string, unknown> = {};
  const tabsProps = props as Record<string, unknown>;
  if (tabsProps.textColor) headingStyle.color = tabsProps.textColor as string;
  if (tabsProps.fontSize) headingStyle.fontSize = `${tabsProps.fontSize}px`;

  return (
    <ProductBlockSection block={block} style={headingStyle} className="mt-8 border-t border-zinc-200 px-4 pt-6 sm:px-6">
      <div className="border-b border-zinc-200">
        <div className="-mb-px flex gap-6 overflow-x-auto" role="tablist" aria-label="Product information">
          {tabs.map((tab, index) => (
            <button
              key={tab.id}
              id={`product-tab-${block.id}-${tab.id}`}
              type="button"
              data-lp-el="tab"
              role="tab"
              aria-selected={activeIndex === index}
              aria-controls={`product-panel-${block.id}`}
              tabIndex={activeIndex === index ? 0 : -1}
              onClick={() => setActiveTab(index)}
              onKeyDown={(event) => {
                const nextIndex =
                  event.key === "ArrowRight"
                    ? (activeIndex + 1) % tabs.length
                    : event.key === "ArrowLeft"
                      ? (activeIndex - 1 + tabs.length) % tabs.length
                      : event.key === "Home"
                        ? 0
                        : event.key === "End"
                          ? tabs.length - 1
                          : activeIndex;
                if (nextIndex !== activeIndex) {
                  event.preventDefault();
                  setActiveTab(nextIndex);
                  document.getElementById(`product-tab-${block.id}-${tabs[nextIndex].id}`)?.focus();
                }
              }}
              className={`whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-medium ${
                activeIndex === index
                  ? "border-zinc-900 text-zinc-900"
                  : "border-transparent text-zinc-500 hover:text-zinc-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      <div
        id={`product-panel-${block.id}`}
        role="tabpanel"
        aria-labelledby={`product-tab-${block.id}-${active.id}`}
        className="prose prose-zinc max-w-none py-6"
        data-lp-el="content"
      >
        {isDescription && value ? (
          <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }} />
        ) : (
          <p className="whitespace-pre-wrap">{value || "No information is available."}</p>
        )}
      </div>
    </ProductBlockSection>
  );
}

function ProductBadgesBlock({ block }: { block: Block }) {
  const showSale = productBlockSettingValue(block, "showSale") !== false;
  const showStock = productBlockSettingValue(block, "showStock") !== false;
  const showType = productBlockSettingValue(block, "showType") !== false;
  return (
    <ProductBlockSection block={block}>
      <ProductBadges showSale={showSale} showStock={showStock} showType={showType} />
    </ProductBlockSection>
  );
}

function ProductBreadcrumbsBlock({ block }: { block: Block }) {
  const showHome = productBlockSettingValue(block, "showHome") !== false;
  return (
    <ProductBlockSection block={block}>
      <ProductBreadcrumbs showHome={showHome} />
    </ProductBlockSection>
  );
}

function ProductVariantSelectorBlock({ block }: { block: Block }) {
  const heading = productBlockSettingValue(block, "heading");
  const showSwatches = productBlockSettingValue(block, "showSwatches") !== false;
  return (
    <ProductBlockSection block={block}>
      <ProductVariantSelector heading={typeof heading === "string" ? heading : undefined} showSwatches={showSwatches} />
    </ProductBlockSection>
  );
}

function ProductTypePanelBlock({ block }: { block: Block }) {
  const context = useProductTemplateContext();
  if (!context) return null;
  const showDetails = productBlockSettingValue(block, "showDetails") !== false;
  if (!showDetails) return null;
  return (
    <ProductBlockSection block={block}>
      <ProductTypePanel />
    </ProductBlockSection>
  );
}

function ProductReviewsBlock({ block }: { block: Block }) {
  const heading = productBlockSettingValue(block, "heading");
  const limit = productBlockSettingValue(block, "limit");
  const showForm = productBlockSettingValue(block, "showForm");
  const props = block.props as Record<string, unknown>;
  const headingStyle: Record<string, unknown> = {};
  if (props.textColor) headingStyle.color = props.textColor;
  if (props.fontSize) headingStyle.fontSize = `${props.fontSize}px`;
  return (
    <ProductBlockSection block={block} style={headingStyle}>
      <ProductReviews
        heading={typeof heading === "string" ? heading : undefined}
        limit={typeof limit === "number" ? limit : undefined}
        showForm={showForm !== false}
      />
    </ProductBlockSection>
  );
}

function ProductRelationsBlock({ block }: { block: Block }) {
  const heading = productBlockSettingValue(block, "heading");
  const source = productBlockSettingValue(block, "source");
  const limit = productBlockSettingValue(block, "limit");
  const props = block.props as Record<string, unknown>;
  const headingStyle: Record<string, unknown> = {};
  if (props.textColor) headingStyle.color = props.textColor;
  if (props.fontSize) headingStyle.fontSize = `${props.fontSize}px`;
  return (
    <ProductBlockSection block={block} style={headingStyle}>
      <ProductRelations
        heading={typeof heading === "string" ? heading : undefined}
        source={typeof source === "string" ? source : undefined}
        limit={typeof limit === "number" ? limit : undefined}
      />
    </ProductBlockSection>
  );
}

function StickyPurchaseBarBlock({ block }: { block: Block }) {
  const showOnDesktop = productBlockSettingValue(block, "showOnDesktop") === true;
  return <StickyPurchaseBar showOnDesktop={showOnDesktop} />;
}

export const PRODUCT_TEMPLATE_BLOCK_RENDERERS: Record<
  string,
  ComponentType<{ block: Block; ctx: RegionContext }>
> = {
  productTitle: ProductTitleBlock,
  productPrice: ProductPriceBlock,
  productGallery: ProductGalleryBlock,
  productShortDescription: ProductShortDescriptionBlock,
  productDescription: ProductDescriptionBlock,
  productSku: ProductSkuBlock,
  productStock: ProductStockBlock,
  productSpecifications: ProductSpecificationsBlock,
  productPurchase: ProductPurchaseBlock,
  productTabs: ProductTabsBlock,
  productBadges: ProductBadgesBlock,
  productBreadcrumbs: ProductBreadcrumbsBlock,
  productVariantSelector: ProductVariantSelectorBlock,
  productTypePanel: ProductTypePanelBlock,
  productReviews: ProductReviewsBlock,
  productRelations: ProductRelationsBlock,
  stickyPurchaseBar: StickyPurchaseBarBlock,
};
