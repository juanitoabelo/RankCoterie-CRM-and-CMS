import { describe, expect, it } from "vitest";
import {
  countWordsFromHtml,
  DEFAULT_ALT_INTRO_MIN_WORDS,
  generateAlternateIntro,
  normalizeAltIntroMinWords,
} from "./geo-category-alt-intro";

const longParentContent = Array.from(
  { length: 24 },
  (_, index) =>
    `<p>Our ${index + 1} local resource explains how {{catName}} support works across {{region}}.</p>`,
).join("");

describe("generateAlternateIntro", () => {
  it("uses the selected geographic area and preserves tokens", () => {
    const result = generateAlternateIntro({
      areaPart: "NORTHERN",
      stateName: "New South Wales",
      cityIntroHtml: "<p>Find help {{in region}} with {{catName}}.</p>",
      parentContentHtml: "<p>Parent guidance for {{catName}}.</p>",
    });

    expect(result.html).toContain("Serving the northern area of {{region}} in New South Wales");
    expect(result.html).toContain("Find help {{in region}} with {{catName}}.");
    expect(result.html).toContain("Parent guidance for {{catName}}.");
    expect(result.html).toContain("{{near region}}");
    expect(result.html).not.toContain("main GeoCategory page");
    expect(result.html).not.toContain("Use this page alongside the parent");
  });

  it("writes city-specific copy when a city name is supplied", () => {
    const result = generateAlternateIntro({
      areaPart: "",
      cityName: "San Diego",
      stateName: "California",
      cityIntroHtml: "<p>Find help {{in region}} with {{catName}}.</p>",
    });

    expect(result.html).toContain("guide for San Diego, California");
    expect(result.html).toContain("what matters in San Diego, California");
    expect(result.html).toContain("{{catName}}");
  });

  it("builds from parent/state/city content and removes duplicate paragraphs", () => {
    const shared = "<p>Shared guidance for {{catName}}.</p>";
    const result = generateAlternateIntro({
      areaPart: "SOUTHERN",
      cityIntroHtml: shared,
      parentContentHtml: `${shared}<p>Parent-only guidance.</p>`,
      stateIntroHtml: "<p>State-only guidance.</p>",
    });

    expect(result.html.match(/Shared guidance/g)).toHaveLength(1);
    expect(result.html).toContain("Parent-only guidance.");
    expect(result.html).toContain("State-only guidance.");
    expect(result.html).toContain("Serving the southern area of {{region}}");
  });

  it("meets the internal word target when source content is substantial", () => {
    const result = generateAlternateIntro({
      areaPart: "EASTERN",
      cityIntroHtml: "<p>City intro for {{in region}}.</p>",
      parentContentHtml: longParentContent,
    });

    expect(result.wordCount).toBeGreaterThanOrEqual(DEFAULT_ALT_INTRO_MIN_WORDS);
    expect(result.meetsMinimum).toBe(true);
    expect(countWordsFromHtml(result.html)).toBe(result.wordCount);
  });

  it("pads thin source content to meet the internal word target", () => {
    const result = generateAlternateIntro({
      areaPart: "WESTERN",
      stateName: "CA",
      cityIntroHtml: "<p>Short intro.</p>",
    });

    expect(result.wordCount).toBeGreaterThanOrEqual(DEFAULT_ALT_INTRO_MIN_WORDS);
    expect(result.meetsMinimum).toBe(true);
    expect(result.html).toContain("{{region}}");
    expect(result.html).toContain("{{catName}}");
  });

  it("uses area-specific padding so short generated intros stay distinct", () => {
    const northern = generateAlternateIntro({
      areaPart: "NORTHERN",
      stateName: "CA",
      cityIntroHtml: "<p>Short intro.</p>",
    });
    const southern = generateAlternateIntro({
      areaPart: "SOUTHERN",
      stateName: "CA",
      cityIntroHtml: "<p>Short intro.</p>",
    });

    expect(northern.html).not.toBe(southern.html);
    expect(northern.html).toContain("northern suburbs");
    expect(southern.html).toContain("southern suburbs");
  });

  it("returns empty output when every source field is empty", () => {
    expect(
      generateAlternateIntro({ areaPart: "CENTRAL", cityIntroHtml: "   ", parentContentHtml: "" }),
    ).toEqual({ html: "", wordCount: 0, meetsMinimum: false });
  });

  it("omits the area preamble when no area is selected", () => {
    const result = generateAlternateIntro({
      areaPart: "",
      cityIntroHtml: "<p>Find help {{in region}}.</p>",
    });

    expect(result.html).toContain("Find help {{in region}}.");
    expect(result.html).not.toContain("Serving the");
  });

  it("uses a configured minimum instead of the default", () => {
    const result = generateAlternateIntro({
      areaPart: "CENTRAL",
      stateName: "CA",
      cityIntroHtml: "<p>Short intro.</p>",
      minWords: 800,
    });

    expect(result.wordCount).toBeGreaterThanOrEqual(800);
    expect(result.meetsMinimum).toBe(true);
  });
});

describe("normalizeAltIntroMinWords", () => {
  it("defaults to 600 words", () => {
    expect(DEFAULT_ALT_INTRO_MIN_WORDS).toBe(600);
    expect(normalizeAltIntroMinWords(undefined)).toBe(600);
    expect(normalizeAltIntroMinWords("invalid")).toBe(600);
  });

  it("clamps configured values to a safe range", () => {
    expect(normalizeAltIntroMinWords(300)).toBe(300);
    expect(normalizeAltIntroMinWords("900")).toBe(900);
    expect(normalizeAltIntroMinWords(1)).toBe(150);
    expect(normalizeAltIntroMinWords(99999)).toBe(5000);
  });
});
