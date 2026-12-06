import { describe, expect, it } from "vitest";
import type { CatalogCategory, CatalogRegion, CategoryRegionContent } from "./catalog";
import { resolveCanonicalGeoFaqs, resolveRegionFaqs } from "./regionTemplate";
import {
  resolveAlternativeIntro,
  resolveCategoryContent,
  resolveCityAlternativeIntro,
  resolveStateAlternativeIntro,
} from "./resolveContent";

const CATALOG_CATEGORY = {
  description: "<p>Shared {{catName}} content in {{region}}.</p>",
  stateInit: null,
  stateDesc: null,
  cityInit: null,
  cityDesc: null,
  faq: [],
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

  describe("resolveAlternativeIntro", () => {
    it("keeps state intros separate from Region Content Box fallbacks", () => {
      const state = city({ city: null, areaPart: null, custom1: "<p>Region box 1</p>" });
      const category = { ...CATALOG_CATEGORY, stateInit: "<p>Static state intro</p>" };
      expect(resolveAlternativeIntro(category, state, [])).toBe("<p>Static state intro</p>");
    });

    it("resolves state and city alternative intros independently", () => {
      const exactCityIntro: CategoryRegionContent = {
        categoryId: "cat-wilderness",
        state: "CA",
        areaPart: "SOUTHERN",
        regionId: "region-san-diego",
        text: "<p>City-specific intro</p>",
      };

      expect(resolveStateAlternativeIntro(CATALOG_CATEGORY, city(), [...CONTENT, exactCityIntro])).toBe(
        CONTENT[0].text,
      );
      expect(resolveCityAlternativeIntro(CATALOG_CATEGORY, city(), [...CONTENT, exactCityIntro])).toBe(
        exactCityIntro.text,
      );
    });

    it("prefers exact city, then area, then state alternative intro content", () => {
      const exact: CategoryRegionContent = {
        categoryId: "cat-wilderness",
        state: "CA",
        areaPart: "SOUTHERN",
        regionId: "region-san-diego",
        text: "<p>Exact city intro</p>",
      };
      expect(resolveAlternativeIntro(CATALOG_CATEGORY, city(), [...CONTENT, exact])).toBe(exact.text);
      expect(resolveAlternativeIntro(CATALOG_CATEGORY, city(), CONTENT)).toContain("Southern");
    });

    it("falls back to the static page-kind intro when no alternative content exists", () => {
      const category = {
        ...CATALOG_CATEGORY,
        cityInit: "<p>Static city intro</p>",
      };
      expect(resolveAlternativeIntro(category, city(), [])).toBe("<p>Static city intro</p>");
    });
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

  it("sanitizes token-resolved FAQ answers before they reach the HTML renderer", () => {
    const unsafe: CategoryRegionContent = {
      categoryId: "cat-wilderness",
      state: "CA",
      areaPart: "SOUTHERN",
      regionId: "region-san-diego",
      text: "<p>Unique intro.</p>",
      faq: [{ q: "Safe question", a: '<a href="java&#x09;script:alert(1)">Answer</a>' }],
    };

    expect(resolveRegionFaqs([unsafe], city(), CTX)[0]?.a).toBe("<a>Answer</a>");
  });

  it("falls back from empty exact FAQ to state/area/canonical", () => {
    const emptyExact: CategoryRegionContent = {
      categoryId: "cat-wilderness",
      state: "CA",
      areaPart: "SOUTHERN",
      regionId: "region-san-diego",
      text: "<p>Unique intro.</p>",
      faq: [],
    };
    expect(resolveRegionFaqs([...CONTENT, emptyExact], city(), CTX, [{ q: "Canonical", a: "Answer" }])[0]?.q).toContain("Area FAQ");

    const stateAll: CategoryRegionContent = {
      categoryId: "cat-wilderness",
      state: "CA",
      areaPart: "ALL",
      text: "<p>State intro.</p>",
      faq: [{ q: "Statewide {{in region}}?", a: "State answer." }],
    };
    expect(resolveRegionFaqs([emptyExact, stateAll], city(), CTX, [{ q: "Canonical", a: "Answer" }])[0]?.q).toBe(
      "Statewide in San Diego, CA?",
    );
    expect(resolveRegionFaqs([emptyExact], city(), CTX, [{ q: "Canonical {{in region}}", a: "Answer" }])[0]?.q).toBe(
      "Canonical in San Diego, CA",
    );
  });

  it("uses canonical parent FAQs and dedupes aggregated fallback", () => {
    expect(resolveCanonicalGeoFaqs(CONTENT, [{ q: "Canonical", a: "Answer" }])[0]?.q).toBe("Canonical");
    expect(resolveCanonicalGeoFaqs([...CONTENT, ...CONTENT], [])[0]?.q).toContain("Area FAQ");
  });
});
