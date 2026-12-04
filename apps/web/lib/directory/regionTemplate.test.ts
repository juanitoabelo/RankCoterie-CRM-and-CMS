import { describe, expect, it, vi } from "vitest";
import { catalogRepo } from "@/lib/directory/catalog";
import { resolveRegionTemplateView } from "./regionTemplate";

vi.mock("@/modules/geo-category-template", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@/modules/geo-category-template")>();
  return {
    ...mod,
    resolveGeoCategoryTemplate: async () =>
      ({
        id: "template-state-nav",
        data: JSON.stringify({
          blocks: [{ id: "nav", type: "geoRegionNav", props: {} }],
          containerSettings: {},
        }),
      }) as never,
  };
});

describe("resolveRegionTemplateView state navigation", () => {
  it("groups city child-page links under each state accordion", async () => {
    const cat = await catalogRepo.getCategoryBySlug("wilderness-therapy");
    const reg = await catalogRepo.getRegionBySlug("California-CA");
    if (!cat || !reg) throw new Error("missing fixture");

    const view = await resolveRegionTemplateView({
      repo: catalogRepo,
      cat,
      reg,
      ctx: {},
      introHtml: "",
      descHtml: "",
      alternativeIntroHtml: "",
      stateAlternativeIntroHtml: "",
      cityAlternativeIntroHtml: "",
      regionBox1Html: "",
      regionBox2Html: "",
      faqs: [],
      heroImage: null,
    });

    const california = view?.states.find((state) => state.state === "CA");
    expect(california).toBeDefined();
    expect(california?.cities?.map((city) => city.slug)).toContain("San-Diego-California-CA");
    expect(california?.cities?.[0]?.url).toBe(
      "/g/wilderness-therapy/San-Diego-California-CA/",
    );

    const texas = view?.states.find((state) => state.state === "TX");
    expect(texas?.cities).toEqual([]);
  });
});
