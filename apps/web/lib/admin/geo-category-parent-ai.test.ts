import { describe, expect, it } from "vitest";
import {
  buildAiGeoCategoryParentPrompt,
  getRelevantCompetitorRankingTopics,
  normalizeAiGeoCategoryParentContent,
  validateAiGeoCategoryParentInput,
} from "./geo-category-parent-ai";

describe("GeoCategory parent AI helpers", () => {
  it("requires a title before generating content", () => {
    expect(validateAiGeoCategoryParentInput({ categoryTitle: " " })).toEqual({
      ok: false,
      error: "Enter a GeoCategory title before generating parent content.",
    });
  });

  it("validates and trims parent-generation inputs", () => {
    const result = validateAiGeoCategoryParentInput({
      categoryTitle: " Adoption Support ",
      parentContentHtml: " <p>Current information</p> ",
      competitorResearchNotes: " Questions about eligibility ",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.input.categoryTitle).toBe("Adoption Support");
      expect(result.input.parentContentHtml).toBe("<p>Current information</p>");
      expect(result.input.competitorResearchNotes).toBe("Questions about eligibility");
    }
  });

  it("uses only relevant tracked competitor ranking topics and favors stronger rankings", () => {
    const topics = getRelevantCompetitorRankingTopics(
      [
        { keyword: "adoption support guide", position: 11 },
        { keyword: "adoption support guide", position: 4 },
        { keyword: "foster care resources", position: 8 },
        { keyword: "unrelated plumbing service", position: 1 },
      ],
      "Adoption Support",
    );

    expect(topics).toEqual(["adoption support guide"]);
  });

  it("uses brand voice and topic-only competitor research without copying competitor text", () => {
    const prompt = buildAiGeoCategoryParentPrompt({
      categoryTitle: "Adoption Support",
      competitorResearchNotes: "Questions about eligibility and finding local support",
      competitorRankingTopics: ["adoption support eligibility"],
      companyName: "Example Organization",
      brandVoice: {
        tone: "Warm and practical",
        donts: "Do not make guarantees",
      },
      existingGeoCategoryPages: [
        { title: "Foster Care", description: "<p>Support for foster families.</p>" },
      ],
    });

    expect(prompt.user).toContain("Adoption Support");
    expect(prompt.user).toContain("Questions about eligibility and finding local support");
    expect(prompt.user).toContain("adoption support eligibility");
    expect(prompt.user).toContain("Warm and practical");
    expect(prompt.user).toContain("Foster Care: Support for foster families.");
    expect(prompt.system).toContain("never reproduce, closely paraphrase, imitate");
    expect(prompt.system).toContain("not already covered by the existing GeoCategory pages");
  });

  it("escapes generated text when converting paragraphs to HTML", () => {
    expect(normalizeAiGeoCategoryParentContent("First & useful.\n\n<script>alert(1)</script>"))
      .toBe("<p>First &amp; useful.</p><p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
  });
});
