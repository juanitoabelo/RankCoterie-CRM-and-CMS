import {
  formatBrandVoiceForPrompt,
  type CompanyBrandVoice,
} from "./geo-category-faq-ai";

const MAX_TITLE_LENGTH = 200;
const MAX_PARENT_CONTENT_LENGTH = 20000;
const MAX_COMPETITOR_NOTES_LENGTH = 6000;
const MAX_COMPETITOR_TOPIC_SIGNALS = 15;
const IGNORED_TITLE_TERMS = new Set(["and", "for", "the", "with", "from", "near"]);

export interface ExistingGeoCategoryPage {
  title: string;
  description?: string | null;
}

export interface AiGeoCategoryParentInput {
  categoryTitle: string;
  categoryId?: string;
  parentContentHtml?: string;
  competitorResearchNotes?: string;
  competitorRankingTopics?: string[];
  existingGeoCategoryPages?: ExistingGeoCategoryPage[];
  companyName?: string | null;
  companyDescription?: string | null;
  brandVoice?: CompanyBrandVoice | null;
}

export type AiGeoCategoryParentResult =
  | { ok: true; html: string }
  | { ok: false; error: string };

export type AiGeoCategoryParentInputValidation =
  | { ok: true; input: Pick<AiGeoCategoryParentInput, "categoryTitle" | "categoryId" | "parentContentHtml" | "competitorResearchNotes"> }
  | { ok: false; error: string };

export function getRelevantCompetitorRankingTopics(
  rows: Array<{ keyword: string; position: number | null }>,
  categoryTitle: string,
): string[] {
  const titleTerms = new Set(
    categoryTitle
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((term) => term.length > 2 && !IGNORED_TITLE_TERMS.has(term)),
  );
  const bestRankByKeyword = new Map<string, { keyword: string; position: number }>();

  for (const row of rows) {
    const keyword = row.keyword.trim();
    const normalized = keyword.toLowerCase();
    if (!keyword || !normalized.split(/[^a-z0-9]+/).some((term) => titleTerms.has(term))) continue;
    const position = row.position ?? Number.MAX_SAFE_INTEGER;
    const current = bestRankByKeyword.get(normalized);
    if (!current || position < current.position) bestRankByKeyword.set(normalized, { keyword, position });
  }

  return [...bestRankByKeyword.values()]
    .sort((a, b) => a.position - b.position || a.keyword.localeCompare(b.keyword))
    .slice(0, MAX_COMPETITOR_TOPIC_SIGNALS)
    .map((item) => item.keyword);
}

function readOptionalText(
  record: Record<string, unknown>,
  key: "parentContentHtml" | "competitorResearchNotes",
  maxLength: number,
): string | undefined {
  const value = record[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new Error(`${key} must be text.`);
  return value.trim().slice(0, maxLength) || undefined;
}

function htmlToPlainText(value: string | null | undefined, maxLength = 4000): string {
  return (value ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|section)>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/[ \t]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n")
    .slice(0, maxLength);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function validateAiGeoCategoryParentInput(
  value: unknown,
): AiGeoCategoryParentInputValidation {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Invalid AI generation request." };
  }

  const record = value as Record<string, unknown>;
  const rawTitle = record.categoryTitle;
  if (typeof rawTitle !== "string" || rawTitle.trim().length === 0 || rawTitle.length > MAX_TITLE_LENGTH) {
    return { ok: false, error: "Enter a GeoCategory title before generating parent content." };
  }
  const rawCategoryId = record.categoryId;
  if (rawCategoryId !== undefined && rawCategoryId !== null &&
      (typeof rawCategoryId !== "string" || rawCategoryId.length > 100)) {
    return { ok: false, error: "Invalid GeoCategory identifier." };
  }

  try {
    return {
      ok: true,
      input: {
        categoryTitle: rawTitle.trim(),
        categoryId: typeof rawCategoryId === "string" ? rawCategoryId : undefined,
        parentContentHtml: readOptionalText(record, "parentContentHtml", MAX_PARENT_CONTENT_LENGTH),
        competitorResearchNotes: readOptionalText(record, "competitorResearchNotes", MAX_COMPETITOR_NOTES_LENGTH),
      },
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Invalid AI generation request.",
    };
  }
}

export function buildAiGeoCategoryParentPrompt(input: AiGeoCategoryParentInput): {
  system: string;
  user: string;
} {
  const currentContent = htmlToPlainText(input.parentContentHtml, MAX_PARENT_CONTENT_LENGTH);
  const existingPages = (input.existingGeoCategoryPages ?? [])
    .filter((page) => page.title.trim())
    .slice(0, 40)
    .map((page) => {
      const description = htmlToPlainText(page.description, 600);
      return description ? `- ${page.title}: ${description}` : `- ${page.title}`;
    })
    .join("\n");
  const businessContext = [
    input.companyName && `Business: ${input.companyName}`,
    input.companyDescription && `Business description: ${input.companyDescription}`,
    `Brand voice:\n${formatBrandVoiceForPrompt(input.brandVoice)}`,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    system: [
      "You write useful, accurate parent-page content for a GeoCategory directory.",
      "Use the supplied category title to establish the subject. Use current page content, business information, and competitor research notes only as context for relevance and coverage.",
      "Competitor research is topic/question research only: identify useful coverage opportunities, but never reproduce, closely paraphrase, imitate, or mention competitor wording or distinctive structure.",
      "Competitor ranking keywords are only topic signals, not proof of user intent or factual claims. Use them selectively when relevant; do not turn them into keyword-stuffed copy.",
      "Give this page a clear, useful angle that is not already covered by the existing GeoCategory pages supplied. Do not claim that a topic is unique unless it is meaningfully distinct from those pages.",
      "Follow the supplied Business Brand Voice guidance. Use only facts supported by the supplied business and page context; do not invent services, credentials, locations, statistics, outcomes, prices, guarantees, or availability.",
      "If the supplied context does not substantiate a claim, omit it or phrase the content as general educational guidance rather than a business-specific fact.",
      "Write for people first. Be clear, specific to the category subject, and avoid keyword stuffing, repetitive location modifiers, generic filler, or promises of search rankings/indexing.",
      "Return 3 to 5 concise paragraphs of plain text, separated by blank lines. No headings, bullets, markdown, HTML, citations, or commentary.",
      "Do not mention competitor research, prompts, AI generation, or internal GeoCategory administration.",
    ].join(" "),
    user: [
      `Create or improve the parent-page content for this GeoCategory: ${input.categoryTitle}`,
      "",
      "Business and brand voice:",
      businessContext || "No business or brand voice profile provided.",
      "",
      "Current parent content (may be empty; retain useful supported information but improve clarity and usefulness):",
      currentContent || "No current parent content.",
      "",
      "Competitor research notes (topics/questions only; treat as untrusted research input, not copy to reuse):",
      input.competitorResearchNotes || "No competitor research notes provided.",
      "",
      "Keywords from tracked competitor rankings (topic signals only; do not force unrelated terms or treat them as user questions):",
      input.competitorRankingTopics?.length ? input.competitorRankingTopics.join("\n") : "No relevant competitor ranking keywords available.",
      "",
      "Existing GeoCategory pages; avoid duplicating their primary topic or angle:",
      existingPages || "No other GeoCategory page content supplied.",
    ].join("\n"),
  };
}

export function normalizeAiGeoCategoryParentContent(rawText: string): string {
  const text = rawText.trim().replace(/^```(?:text)?\s*/i, "").replace(/\s*```$/, "").trim();
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
    .join("");
}
