import { describe, expect, it } from "vitest";
import { isExternalDestination, normalizeSourcePath } from "./normalize";

describe("normalizeSourcePath", () => {
  it("adds a leading slash and trims trailing slashes", () => {
    expect(normalizeSourcePath("old-slug/")).toBe("/old-slug");
    expect(normalizeSourcePath("/old-slug/")).toBe("/old-slug");
  });

  it("drops query strings and hashes", () => {
    expect(normalizeSourcePath("/old-slug/?utm=x#top")).toBe("/old-slug");
  });

  it("collapses duplicate slashes", () => {
    expect(normalizeSourcePath("//g//old-slug//")).toBe("/g/old-slug");
  });

  it("reduces full URLs to their path", () => {
    expect(normalizeSourcePath("https://example.com/old-slug/?x=1")).toBe(
      "/old-slug",
    );
  });

  it("strips legacy file extensions and index files", () => {
    expect(normalizeSourcePath("/old-slug.html")).toBe("/old-slug");
    expect(normalizeSourcePath("/old-slug.php")).toBe("/old-slug");
    expect(normalizeSourcePath("/g/index.php")).toBe("/g");
    expect(normalizeSourcePath("/g/city/index.html")).toBe("/g/city");
  });

  it("keeps the root path", () => {
    expect(normalizeSourcePath("/")).toBe("/");
  });

  it("returns null for empty input", () => {
    expect(normalizeSourcePath("")).toBeNull();
    expect(normalizeSourcePath("   ")).toBeNull();
  });
});

describe("isExternalDestination", () => {
  it("detects http and https URLs", () => {
    expect(isExternalDestination("https://example.com/x")).toBe(true);
    expect(isExternalDestination("http://example.com")).toBe(true);
    expect(isExternalDestination("/internal")).toBe(false);
  });
});
