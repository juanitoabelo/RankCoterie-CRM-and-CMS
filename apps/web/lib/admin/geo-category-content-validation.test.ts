import { describe, expect, it } from "vitest";
import { DEFAULT_ALT_INTRO_MIN_WORDS, generateAlternateIntro } from "./geo-category-alt-intro";
import {
  alternateIntroFingerprint,
  validateAllAlternateIntroRows,
  validateAlternateIntroRows,
  validateCityAlternateIntroRows,
  validateGeoCategorySeoFields,
} from "./geo-category-content-validation";

const baseCopy = `${"Practical {{catName}} information for people in {{region}}. ".repeat(100)}`;
const distinctCopy = `${"Compare {{catName}} options near {{region}} with clear local guidance. ".repeat(100)}`;
const belowDefaultCopy = `${"Practical {{catName}} information for people in {{region}}. ".repeat(45)}`;

describe("validateAlternateIntroRows", () => {
  it("rejects copy below the internal word target", () => {
    const result = validateAlternateIntroRows([
      { state: "TX", areaPart: "NORTHERN", customText: "<p>{{catName}} in {{region}}.</p>" },
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain(`${DEFAULT_ALT_INTRO_MIN_WORDS}`);
  });

  it("respects a configured minimum word count", () => {
    expect(
      validateAlternateIntroRows(
        [{ state: "TX", areaPart: "NORTHERN", customText: belowDefaultCopy }],
        300,
      ),
    ).toEqual({ ok: true });
  });

  it("accepts a generated intro from thin parent content", () => {
    const generated = generateAlternateIntro({
      areaPart: "NORTHERN",
      stateName: "CA",
      parentContentHtml: "<p>Short parent content for {{catName}} in {{region}}.</p>",
    });

    expect(
      validateAlternateIntroRows([
        { state: "CA", areaPart: "NORTHERN", customText: generated.html },
      ]),
    ).toEqual({ ok: true });
  });

  it("accepts generated intros from thin parent content across every area", () => {
    const areaParts = ["NORTHERN", "SOUTHERN", "EASTERN", "WESTERN", "CENTRAL"];
    const rows = areaParts.map((areaPart) => ({
      state: "CA",
      areaPart,
      customText: generateAlternateIntro({
        areaPart,
        stateName: "CA",
        parentContentHtml: "<p>Short parent content for {{catName}} in {{region}}.</p>",
      }).html,
    }));

    expect(validateAlternateIntroRows(rows)).toEqual({ ok: true });
  });

  it("rejects copy without region and category tokens", () => {
    const result = validateAlternateIntroRows([
      { state: "TX", areaPart: "NORTHERN", customText: `<p>${"Generic program guidance. ".repeat(220)}</p>` },
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("{{region}}");
  });

  it("rejects identical copy reused for different regions", () => {
    const result = validateAlternateIntroRows([
      { state: "TX", areaPart: "NORTHERN", customText: baseCopy },
      { state: "CA", areaPart: "SOUTHERN", customText: baseCopy },
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("duplicates");
  });

  it("rejects duplicate copy when only localization tokens differ", () => {
    const result = validateAlternateIntroRows([
      { state: "TX", areaPart: "NORTHERN", customText: baseCopy },
      {
        state: "CA",
        areaPart: "SOUTHERN",
        customText: baseCopy.replaceAll("{{region}}", "{{in region}}"),
      },
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("duplicates");
  });

  it("accepts distinct token-preserving copy", () => {
    expect(
      validateAlternateIntroRows([
        { state: "TX", areaPart: "NORTHERN", customText: baseCopy },
        { state: "CA", areaPart: "SOUTHERN", customText: distinctCopy },
      ]).ok,
    ).toBe(true);
  });

  it("generates the same fingerprint after token and markup normalization", () => {
    expect(alternateIntroFingerprint(`<p>${baseCopy}</p>`)).toBe(
      alternateIntroFingerprint(`<div>${baseCopy.replaceAll("{{region}}", "{{in region}}")}</div>`),
    );
  });
});

describe("validateCityAlternateIntroRows", () => {
  it("rejects city copy missing the category or region token", () => {
    const result = validateCityAlternateIntroRows([
      { regionId: "region-san-diego", customText: `<p>${"Generic city guidance. ".repeat(220)}</p>` },
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("{{region}}");
  });

  it("rejects identical copy reused for different city regions", () => {
    const result = validateCityAlternateIntroRows([
      { regionId: "region-san-diego", customText: baseCopy },
      { regionId: "region-los-angeles", customText: baseCopy },
    ]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("duplicates");
  });

  it("accepts distinct city copy", () => {
    expect(
      validateCityAlternateIntroRows([
        { regionId: "region-san-diego", customText: baseCopy },
        { regionId: "region-los-angeles", customText: distinctCopy },
      ]).ok,
    ).toBe(true);
  });
});

describe("validateAllAlternateIntroRows", () => {
  it("rejects a city row that duplicates a state/area row", () => {
    const result = validateAllAlternateIntroRows(
      [{ state: "CA", areaPart: "SOUTHERN", customText: baseCopy }],
      [{ regionId: "CA-San-Diego", customText: baseCopy }],
    );

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("duplicates");
  });
});

describe("validateGeoCategorySeoFields", () => {
  it("rejects a shared SEO title without a region token", () => {
    const result = validateGeoCategorySeoFields({
      seoTitle: "Wilderness Therapy Programs",
      metaDesc: null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("SEO title");
  });

  it("rejects a shared meta description without a region token", () => {
    const result = validateGeoCategorySeoFields({
      seoTitle: "Wilderness Therapy {{in region}}",
      metaDesc: "Programs for families.",
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("Meta description");
  });

  it("accepts region-aware SEO fields", () => {
    expect(
      validateGeoCategorySeoFields({
        seoTitle: "Wilderness Therapy {{in region}}",
        metaDesc: "Compare {{catName}} programs in {{region}}.",
      }).ok,
    ).toBe(true);
  });
});
