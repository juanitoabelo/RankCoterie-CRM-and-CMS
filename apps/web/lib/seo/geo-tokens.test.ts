import { describe, expect, it } from "vitest";
import { resolveRegionHeading } from "./geo-tokens";

describe("resolveRegionHeading", () => {
  const options = {
    regionName: "San Diego, CA",
    regionUrlPart: "San-Diego-California-CA",
    categoryName: "Wilderness Therapy",
  };

  it("renders a default category heading and appends the region", () => {
    expect(resolveRegionHeading(null, options)).toBe("Wilderness Therapy in San Diego, CA");
  });

  it("renders region tokens without appending a duplicate region phrase", () => {
    expect(resolveRegionHeading("Help {{in region}}", options)).toBe("Help in San Diego, CA");
  });

  it("does not append the region when it is already present", () => {
    expect(resolveRegionHeading("Wilderness Therapy in San Diego, CA", options)).toBe(
      "Wilderness Therapy in San Diego, CA",
    );
  });

  it("renders the category token from an authored heading", () => {
    expect(resolveRegionHeading("{{catName}} programs", options)).toBe(
      "Wilderness Therapy programs in San Diego, CA",
    );
  });

  it("strips region tokens when no region is active", () => {
    expect(resolveRegionHeading("Help {{in region}}", { categoryName: "Wilderness Therapy" })).toBe(
      "Help",
    );
  });
});
