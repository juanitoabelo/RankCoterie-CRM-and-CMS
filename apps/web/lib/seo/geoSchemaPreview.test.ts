import { describe, expect, it } from "vitest";
import type { CatalogCategory, CatalogRegion, CategoryRegionContent } from "@/lib/directory/catalog";
import { buildGeoSchemaPreviews } from "./geoSchemaPreview";
import { SITE_URL } from "./geoCategorySeo";

const category: CatalogCategory = {
  id: "cat-1",
  slug: "wilderness-therapy",
  title: "Wilderness Therapy",
  parentSlug: null,
  description: "Help for families {{in region}}.",
  stateInit: null,
  stateDesc: null,
  cityInit: null,
  cityDesc: null,
  seoTitle: "Wilderness Therapy {{in region}}",
  metaDesc: "Compare programs {{in region}}.",
  metaKeywords: [],
  focusKeyphrase: null,
  ogImage: null,
  canonicalUrl: null,
  robotsIndex: true,
  robotsFollow: true,
  jsonSchema: null,
  faq: [],
  author: null,
  authorUrl: null,
};

const state: CatalogRegion = {
  id: "CA",
  state: "CA",
  stateFull: "California",
  city: null,
  areaPart: null,
  slug: "California-CA",
  custom1: null,
  custom2: null,
  priority: 1,
};

const city: CatalogRegion = {
  id: "CA-SD",
  state: "CA",
  stateFull: "California",
  city: "San Diego",
  areaPart: "SOUTHERN",
  slug: "San-Diego-California-CA",
  custom1: null,
  custom2: null,
  priority: 2,
};

const contentRows: CategoryRegionContent[] = [
  {
    categoryId: "cat-1",
    state: "CA",
    areaPart: "ALL",
    text: "",
    faq: [{ q: "How much does it cost {{in region}}?", a: "It varies." }],
  },
];

describe("buildGeoSchemaPreviews", () => {
  const previews = buildGeoSchemaPreviews({
    category,
    regions: [state, city],
    contentRows,
    organization: { name: "Canopy Test Co" },
  });

  it("builds parent, state, city, and pagination previews", () => {
    expect(previews.map((preview) => preview.kind)).toEqual([
      "parent",
      "state",
      "city",
      "pagination",
    ]);
    expect(previews.map((preview) => preview.url)).toEqual([
      `${SITE_URL}/g/wilderness-therapy/`,
      `${SITE_URL}/g/wilderness-therapy/California-CA/`,
      `${SITE_URL}/g/wilderness-therapy/San-Diego-California-CA/`,
      `${SITE_URL}/g/wilderness-therapy/California-CA/page/2/`,
    ]);
  });

  it("includes the global organization on every generated page preview", () => {
    for (const preview of previews) {
      const nodes = preview.schema["@graph"] as Array<Record<string, unknown>>;
      expect(nodes.some((node) => node["@type"] === "Organization")).toBe(true);
    }
  });

  it("renders region tokens differently for state and city previews", () => {
    const statePreview = previews.find((preview) => preview.kind === "state")!;
    const cityPreview = previews.find((preview) => preview.kind === "city")!;

    expect(JSON.stringify(statePreview.schema)).toContain("California");
    expect(JSON.stringify(cityPreview.schema)).toContain("San Diego");
  });
});
