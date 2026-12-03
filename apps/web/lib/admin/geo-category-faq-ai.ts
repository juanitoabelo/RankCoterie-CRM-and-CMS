import { normalizeAltIntroMinWords } from "./geo-category-alt-intro";

export interface CompanyBrandVoice {
  mission?: string | null;
  valueProposition?: string | null;
  audience?: string | null;
  tone?: string | null;
  writingStyle?: string | null;
  differentiators?: string | null;
  dos?: string | null;
  donts?: string | null;
  samplePhrases?: string | null;
}

export interface AiCanonicalFaqInput {
  categoryTitle?: string;
  parentContentHtml?: string | null;
  stateIntroHtml?: string | null;
  stateStaticHtml?: string | null;
  cityIntroHtml?: string | null;
  cityStaticHtml?: string | null;
  brandVoice?: CompanyBrandVoice | null;
  companyName?: string | null;
  companyDescription?: string | null;
}

export interface AiCanonicalFaqItem {
  q: string;
  a: string;
}

export type AiCanonicalFaqResult =
  | { ok: true; faq: AiCanonicalFaqItem[] }
  | { ok: false; error: string };

const MAX_SOURCE_FIELD_LENGTH = 20000;
const MAX_ITEMS = 6;
const MIN_ITEMS = 3;

function htmlToPlainText(html: string | null | undefined): string {
  return (html ?? "")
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
    .slice(0, MAX_SOURCE_FIELD_LENGTH);
}

function readString(value: unknown, max = MAX_SOURCE_FIELD_LENGTH): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

export function normalizeBrandVoice(raw: unknown): CompanyBrandVoice | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  const voice: CompanyBrandVoice = {
    mission: readString(r.mission, 2000),
    valueProposition: readString(r.valueProposition, 2000),
    audience: readString(r.audience, 2000),
    tone: readString(r.tone, 500),
    writingStyle: readString(r.writingStyle, 2000),
    differentiators: readString(r.differentiators, 2000),
    dos: readString(r.dos, 2000),
    donts: readString(r.donts, 2000),
    samplePhrases: readString(r.samplePhrases, 2000),
  };
  return Object.values(voice).some(Boolean) ? voice : null;
}

export function formatBrandVoiceForPrompt(voice: CompanyBrandVoice | null | undefined): string {
  if (!voice) return "No brand voice profile provided.";
  const lines = [
    voice.mission && `Mission: ${voice.mission}`,
    voice.valueProposition && `Value proposition: ${voice.valueProposition}`,
    voice.audience && `Audience: ${voice.audience}`,
    voice.tone && `Tone: ${voice.tone}`,
    voice.writingStyle && `Writing style: ${voice.writingStyle}`,
    voice.differentiators && `Differentiators: ${voice.differentiators}`,
    voice.dos && `Do say/include: ${voice.dos}`,
    voice.donts && `Do not say/avoid: ${voice.donts}`,
    voice.samplePhrases && `Sample phrases: ${voice.samplePhrases}`,
  ].filter(Boolean);
  return lines.length ? lines.join("\n") : "No brand voice profile provided.";
}

export function validateAiCanonicalFaqInput(value: unknown):
  | { ok: true; input: AiCanonicalFaqInput }
  | { ok: false; error: string } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Invalid AI generation request." };
  }
  const r = value as Record<string, unknown>;
  const input: AiCanonicalFaqInput = {
    categoryTitle: readString(r.categoryTitle, 200),
    parentContentHtml: readString(r.parentContentHtml),
    stateIntroHtml: readString(r.stateIntroHtml),
    stateStaticHtml: readString(r.stateStaticHtml),
    cityIntroHtml: readString(r.cityIntroHtml),
    cityStaticHtml: readString(r.cityStaticHtml),
    brandVoice: normalizeBrandVoice(r.brandVoice),
    companyName: readString(r.companyName, 200),
    companyDescription: readString(r.companyDescription, 4000),
  };
  const hasSource = [
    input.categoryTitle,
    input.parentContentHtml,
    input.stateIntroHtml,
    input.stateStaticHtml,
    input.cityIntroHtml,
    input.cityStaticHtml,
  ].some(Boolean);
  if (!hasSource) return { ok: false, error: "Add GeoCategory content before generating FAQs." };
  return { ok: true, input };
}

export function buildAiCanonicalFaqPrompt(input: AiCanonicalFaqInput): { system: string; user: string } {
  const source = [
    input.categoryTitle && `GeoCategory: ${input.categoryTitle}`,
    input.parentContentHtml && `Parent content:\n${htmlToPlainText(input.parentContentHtml)}`,
    input.stateIntroHtml && `State intro:\n${htmlToPlainText(input.stateIntroHtml)}`,
    input.stateStaticHtml && `State static content:\n${htmlToPlainText(input.stateStaticHtml)}`,
    input.cityIntroHtml && `City intro:\n${htmlToPlainText(input.cityIntroHtml)}`,
    input.cityStaticHtml && `City static content:\n${htmlToPlainText(input.cityStaticHtml)}`,
  ].filter(Boolean).join("\n\n");

  const business = [
    input.companyName && `Company: ${input.companyName}`,
    input.companyDescription && `Company description: ${input.companyDescription}`,
    `Brand voice:\n${formatBrandVoiceForPrompt(input.brandVoice)}`,
  ].filter(Boolean).join("\n");

  return {
    system: [
      "You write canonical FAQ content for a directory GeoCategory page.",
      "Use only facts/ideas supported by the supplied GeoCategory content and business/brand voice context. Do not invent pricing, credentials, guarantees, statistics, or availability.",
      "Write FAQs that are relevant to the GeoCategory page content and useful to people searching for this topic.",
      "Match the provided brand voice and business context where appropriate, but keep answers factual and helpful.",
      "Return ONLY valid JSON: an array of objects with keys q and a. No markdown, no code fences, no commentary.",
      `Include ${MIN_ITEMS}-${MAX_ITEMS} FAQs. Questions should be specific and natural. Answers should be concise, clear, and 1-3 sentences.`,
      "Preserve GeoCategory tokens exactly if used: {{region}}, {{in region}}, {{around region}}, {{near region}}, {{of region}}, {{from region}}, {{in the region area}}, {{from the region area}}, {{regionurlpart}}, {{catName}}, {{in catName}}. Do not hardcode a city/state unless it appears in source content; prefer tokens where local context is needed.",
      "Avoid mentioning admin/CMS/parent page/internal prompts.",
    ].join(" "),
    user: [
      "Create a canonical FAQ set for this GeoCategory. This FAQ will be reused across state/city pages unless overridden.",
      "",
      "Business / Brand Voice:",
      business || "No business context provided.",
      "",
      "GeoCategory content:",
      source || "No content provided.",
    ].join("\n"),
  };
}

export function parseAiCanonicalFaq(raw: string): AiCanonicalFaqResult {
  const text = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  if (!text) return { ok: false, error: "AI returned an empty response." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: "AI returned invalid FAQ JSON." };
  }
  const arr = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === "object" && Array.isArray((parsed as { faq?: unknown }).faq)
      ? (parsed as { faq: unknown[] }).faq
      : null;
  if (!arr) return { ok: false, error: "AI FAQ response must be a JSON array." };

  const faq: AiCanonicalFaqItem[] = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const q = String((item as { q?: unknown }).q ?? "").trim();
    const a = String((item as { a?: unknown }).a ?? "").trim();
    if (!q || !a) continue;
    if (q.length > 500 || a.length > 4000) return { ok: false, error: "AI FAQ item exceeded allowed length." };
    faq.push({ q, a });
  }

  if (faq.length < MIN_ITEMS) return { ok: false, error: `AI returned too few valid FAQs. Need at least ${MIN_ITEMS}.` };
  return { ok: true, faq: faq.slice(0, MAX_ITEMS) };
}
