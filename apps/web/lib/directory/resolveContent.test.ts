import { describe, expect, it } from "vitest";
import type { CatalogRegion, CategoryRegionContent } from "./catalog";
import { resolveRegionFaqs } from "./regionTemplate";
import { resolveCategoryContent } from "./resolveContent";

const CATALOG_CATEGORY = {
  description: "<p>Shared {{catName}} content in {{region}}.</p>",
  stateInit: null,
  stateDesc: null,
  cityInit: null,
  cityDesc: null,
};

function city(overrides: Partial<CatalogRegion> = {}): CatalogRegion {
  return {
    id: "region-san-diego",
    state: "CA",
    stateFull: "California",
    city: "San Diego",
    areaPart: "SOUTHERN",
    slug: "San-Diego-California-CA",
    custom1: null,
    custom2: null,
    priority: 1,
    ...overrides,
  };
}

const CTX = {
  regionName: "San Diego, CA",
  categoryName: "Wilderness Therapy",
};

const CONTENT: CategoryRegionContent[] = [
  {
    categoryId: "cat-wilderness",
    state: "CA",
    areaPart: "ALL",
    text: "<p>State-wide {{catName}} in {{region}}.</p>",
  },
  {
    categoryId: "cat-wilderness",
    state: "CA",
    areaPart: "SOUTHERN",
    text: "<p>Southern {{catName}} in {{region}}.</p>",
    faq: [{ q: "Area FAQ {{in region}}?", a: "Area answer." }],
  },
];

describe("resolveCategoryContent", () => {
  it("prefers an exact city intro over state/area and region fallbacks", () => {
    const exact: CategoryRegionContent = {
      categoryId: "cat-wilderness",
      state: "CA",
      areaPart: "SOUTHERN",
      regionId: "region-san-diego",
      text: "<p>Unique {{catName}} intro for {{region}}.</p>",
    };

    expect(resolveCategoryContent(CATALOG_CATEGORY, city({ custom1: "<p>Region custom.</p>" }), [...CONTENT, exact]).intro).toBe(
      exact.text,
    );
  });

  it("keeps the state/area fallback when no exact city row exists", () => {
    expect(resolveCategoryContent(CATALOG_CATEGORY, city(), CONTENT).intro).toContain("Southern");
  });
});

describe("resolveRegionFaqs", () => {
  it("prefers exact city FAQs over state/area FAQs", () => {
    const exact: CategoryRegionContent = {
      categoryId: "cat-wilderness",
      state: "CA",
      areaPart: "SOUTHERN",
      regionId: "region-san-diego",
      text: "<p>Unique intro.</p>",
      faq: [{ q: "City FAQ {{in region}}?", a: "City answer." }],
    };

    expect(resolveRegionFaqs([...CONTENT, exact], city(), CTX)[0]?.q).toBe(
      "City FAQ in San Diego, CA?",
    );
  });
});
