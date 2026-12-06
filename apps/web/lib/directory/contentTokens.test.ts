import { describe, expect, it } from "vitest";
import { buildGeoContentTokens } from "./contentTokens";

describe("buildGeoContentTokens", () => {
  it("maps the three featured image tokens to their positioned assets", () => {
    const tokens = buildGeoContentTokens([], {
      primary: { imageAssetId: "primary-1", title: 'Main "image"', alt: "<main>", caption: null },
      state: { imageAssetId: "state-1", title: "State image", alt: null, caption: null },
      city: { imageAssetId: "city-1", title: null, alt: null, caption: null },
    });

    expect(tokens.maingeocontentfeturedimage).toContain('/api/assets/primary-1/');
    expect(tokens.maingeocontentfeturedimage).toContain('alt="&lt;main&gt;"');
    expect(tokens.maingeocontentfeturedimage).toContain('title="Main &quot;image&quot;"');
    expect(tokens.stategeocontentfeturedimage).toContain('/api/assets/state-1/');
    expect(tokens.citygeocontentfeturedimage).toContain('/api/assets/city-1/');
  });

  it("returns empty markup for missing images and includes normalized Region Widget tokens", () => {
    const tokens = buildGeoContentTokens([
      { title: "Thanksgiving", tokenName: " Thanksgiving ", content: "<p>Seasonal content</p>", position: 0 },
    ]);

    expect(tokens.maingeocontentfeturedimage).toBe("");
    expect(tokens.thanksgiving).toBe("<p>Seasonal content</p>");
  });
});