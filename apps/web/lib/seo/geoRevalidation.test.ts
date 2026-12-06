import { beforeEach, describe, expect, it, vi } from "vitest";

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }));

import { revalidateAllGeoPages, revalidateGeoCategoryPages, revalidateGeoRegionPages } from "./geoRevalidation";

describe("geo revalidation", () => {
  beforeEach(() => {
    revalidatePath.mockReset();
  });

  it("revalidates parent, child, and pagination pages for a category slug", () => {
    revalidateGeoCategoryPages("wilderness-therapy");

    expect(revalidatePath).toHaveBeenCalledWith("/g/wilderness-therapy", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/g/wilderness-therapy/[region]", "page");
    expect(revalidatePath).toHaveBeenCalledWith(
      "/g/wilderness-therapy/[region]/page/[pageNum]",
      "page",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/(site)/g/wilderness-therapy", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/(site)/g/wilderness-therapy/[region]", "page");
  });

  it("revalidates old and new slugs once each when a category is renamed", () => {
    revalidateGeoCategoryPages(["old-slug", "new-slug", "new-slug"]);

    const calls = revalidatePath.mock.calls.map((call) => call.join("|"));
    expect(calls.filter((call) => call.startsWith("/g/old-slug"))).toEqual([
      "/g/old-slug|page",
      "/g/old-slug/[region]|page",
      "/g/old-slug/[region]/page/[pageNum]|page",
    ]);
    expect(calls.filter((call) => call.startsWith("/g/new-slug"))).toEqual([
      "/g/new-slug|page",
      "/g/new-slug/[region]|page",
      "/g/new-slug/[region]/page/[pageNum]|page",
    ]);
    expect(calls.filter((call) => call.startsWith("/g/new-slug"))).toHaveLength(3);
  });

  it("revalidates every generated geo page when global identity changes", () => {
    revalidateAllGeoPages();

    expect(revalidatePath).toHaveBeenCalledWith("/g/[category]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/g/[category]/[region]", "page");
    expect(revalidatePath).toHaveBeenCalledWith(
      "/g/[category]/[region]/page/[pageNum]",
      "page",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/(site)/g/[category]", "page");
  });

  it("revalidates all Region page and pagination paths after a Region is deleted", () => {
    revalidateGeoRegionPages();

    expect(revalidatePath).toHaveBeenCalledWith("/g/[category]/[region]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/g/[category]/[region]/page/[pageNum]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/(site)/g/[category]/[region]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/(site)/g/[category]/[region]/page/[pageNum]", "page");
  });
});
