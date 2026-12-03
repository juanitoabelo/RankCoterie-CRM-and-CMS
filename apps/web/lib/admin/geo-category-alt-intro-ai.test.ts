import { describe, expect, it } from "vitest";
import {
  buildAiAlternateIntroPrompt,
  normalizeAiAlternateIntro,
  validateAiAlternateIntro,
  validateAiAlternateIntroInput,
} from "./geo-category-alt-intro-ai";
import { DEFAULT_ALT_INTRO_MIN_WORDS } from "./geo-category-alt-intro";

const longValidCopy = `${"Practical {{catName}} information for people in {{region}}. ".repeat(100)}`;
const belowDefaultCopy = `${"Practical {{catName}} information for people in {{region}}. ".repeat(45)}`;

describe("AI alternate intro helpers", () => {
  it("builds a prompt from state, area, tokens, and source fields", () => {
    const prompt = buildAiAlternateIntroPrompt({
      areaPart: "NORTHERN",
      stateName: "New South Wales",
      cityIntroHtml: "<p>Local {{catName}} support.</p>",
      parentContentHtml: "<p>Parent topic detail.</p>",
      brandVoice: { tone: "Warm, clear, and practical" },
    });

    expect(prompt.user).toContain("New South Wales");
    expect(prompt.user).toContain("Northern");
    expect(prompt.user).toContain("Local {{catName}} support.");
    expect(prompt.user).toContain("Parent topic detail.");
    expect(prompt.user).toContain("Warm, clear, and practical");
    expect(prompt.system).toContain("Only make local claims supported by supplied location-specific content.");
    expect(prompt.system).toContain("{{region}}");
    expect(prompt.system).toContain(`${DEFAULT_ALT_INTRO_MIN_WORDS} words`);
    expect(prompt.system).not.toContain("Generate from parent content");
  });

  it("uses a configured minimum in the prompt", () => {
    const prompt = buildAiAlternateIntroPrompt({
      areaPart: "NORTHERN",
      stateName: "New South Wales",
      cityIntroHtml: "<p>Local {{catName}} support.</p>",
      minWords: 300,
    });

    expect(prompt.system).toContain("at least 300 words");
    expect(prompt.system).not.toContain(`at least ${DEFAULT_ALT_INTRO_MIN_WORDS} words`);
  });

  it("builds a city-specific prompt when a city name is supplied", () => {
    const prompt = buildAiAlternateIntroPrompt({
      areaPart: "",
      cityName: "San Diego",
      stateName: "California",
      cityIntroHtml: "<p>Local {{catName}} support.</p>",
    });

    expect(prompt.user).toContain("San Diego");
    expect(prompt.user).toContain("California");
    expect(prompt.user).toContain("Local {{catName}} support.");
    expect(prompt.system).toContain("{{region}}");
  });

  it("converts plain AI paragraphs into escaped HTML", () => {
    const output = normalizeAiAlternateIntro("First paragraph.\n\nSecond & final paragraph.");

    expect(output.html).toBe("<p>First paragraph.</p><p>Second &amp; final paragraph.</p>");
    expect(output.wordCount).toBe(6);
  });

  it("rejects admin/parent-page language", () => {
    const result = validateAiAlternateIntro(
      `This follows the main GeoCategory page. ${longValidCopy}`,
    );

    expect(result.ok).toBe(false);
  });

  it("rejects copy missing required tokens", () => {
    const result = validateAiAlternateIntro("Plain local copy without any required tokens. ".repeat(10));

    expect(result.ok).toBe(false);
  });

  it("rejects copy under the word target", () => {
    const result = validateAiAlternateIntro("Short {{catName}} copy for {{region}}.");

    expect(result.ok).toBe(false);
  });

  it("accepts valid token-preserving copy over the word target", () => {
    const result = validateAiAlternateIntro(longValidCopy);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.output.wordCount).toBeGreaterThanOrEqual(DEFAULT_ALT_INTRO_MIN_WORDS);
      expect(result.output.html).toContain("{{catName}}");
    }
  });

  it("validates copy against a configured minimum", () => {
    expect(validateAiAlternateIntro(belowDefaultCopy, 300).ok).toBe(true);
    expect(validateAiAlternateIntro(belowDefaultCopy).ok).toBe(false);
  });

  it("validates and normalizes server action input", () => {
    const result = validateAiAlternateIntroInput({
      areaPart: "NORTHERN",
      stateName: " New South Wales ",
      parentContentHtml: "Parent details.",
      cityIntroHtml: 42,
    });

    expect(result.ok).toBe(false);
  });

  it("accepts valid server action input with normalized strings", () => {
    const result = validateAiAlternateIntroInput({
      areaPart: "SOUTHERN",
      stateName: " Victoria ",
      cityIntroHtml: "Local {{catName}} details.",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.stateName).toBe("Victoria");
      expect(result.input.cityIntroHtml).toBe("Local {{catName}} details.");
    }
  });

  it("accepts a city target with an empty area part", () => {
    const result = validateAiAlternateIntroInput({
      areaPart: "",
      cityName: " San Diego ",
      stateName: " California ",
      cityIntroHtml: "Local {{catName}} details.",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.cityName).toBe("San Diego");
      expect(result.input.stateName).toBe("California");
    }
  });

  it("rejects city input without a city name or area part", () => {
    const result = validateAiAlternateIntroInput({
      areaPart: "",
      cityIntroHtml: "Local details.",
    });

    expect(result.ok).toBe(false);
  });

  it("rejects invalid area parts", () => {
    const result = validateAiAlternateIntroInput({
      areaPart: "OUTER_SPACE",
      cityIntroHtml: "Local details.",
    });

    expect(result.ok).toBe(false);
  });
});
