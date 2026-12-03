import {
  DEFAULT_ALT_INTRO_MIN_WORDS,
  GEO_AREA_LABELS,
  normalizeAltIntroMinWords,
} from "./geo-category-alt-intro";
import {
  formatBrandVoiceForPrompt,
  type CompanyBrandVoice,
} from "./geo-category-faq-ai";

const FORBIDDEN_PHRASES = [
  "main geocategory page",
  "parent geocategory page",
  "use this page alongside",
  "full overview",
];

const REQUIRED_TOKENS = ["{{region}}", "{{catName}}"];

export interface AiAlternateIntroInput {
  areaPart: string;
  cityName?: string;
  stateName?: string;
  parentContentHtml?: string | null;
  stateIntroHtml?: string | null;
  stateStaticHtml?: string | null;
  cityIntroHtml?: string | null;
  cityStaticHtml?: string | null;
  companyName?: string | null;
  companyDescription?: string | null;
  brandVoice?: CompanyBrandVoice | null;
  minWords?: number;
}

export interface AiAlternateIntroPrompt {
  system: string;
  user: string;
}

export interface AiAlternateIntroOutput {
  html: string;
  wordCount: number;
}

export type AiAlternateIntroValidation =
  | { ok: true; output: AiAlternateIntroOutput }
  | { ok: false; error: string };

export type AiAlternateIntroResult =
  | { ok: true; html: string; wordCount: number }
  | { ok: false; error: string };

export type AiAlternateIntroInputValidation =
  | { ok: true; input: AiAlternateIntroInput }
  | { ok: false; error: string };

const MAX_SOURCE_FIELD_LENGTH = 20000;
const MAX_STATE_NAME_LENGTH = 120;
const MAX_CITY_NAME_LENGTH = 120;

function readSourceField(
  record: Record<string, unknown>,
  key: keyof AiAlternateIntroInput,
): string | undefined {
  const value = record[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new Error(`${key} must be text.`);
  return value.slice(0, MAX_SOURCE_FIELD_LENGTH);
}

export function validateAiAlternateIntroInput(value: unknown): AiAlternateIntroInputValidation {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ok: false, error: "Invalid AI generation request." };
  }

  const record = value as Record<string, unknown>;
  const rawCityName = record.cityName;
  if (
    rawCityName !== undefined &&
    rawCityName !== null &&
    (typeof rawCityName !== "string" || rawCityName.length > MAX_CITY_NAME_LENGTH)
  ) {
    return { ok: false, error: "Invalid city name." };
  }
  const cityName = typeof rawCityName === "string" ? rawCityName.trim() : "";
  const areaPart = record.areaPart;
  if (
    typeof areaPart !== "string" ||
    (!Object.prototype.hasOwnProperty.call(GEO_AREA_LABELS, areaPart) &&
      !(areaPart.trim() === "" && cityName.length > 0))
  ) {
    return { ok: false, error: "Choose a valid geographical area." };
  }

  const rawStateName = record.stateName;
  if (
    rawStateName !== undefined &&
    rawStateName !== null &&
    (typeof rawStateName !== "string" || rawStateName.length > MAX_STATE_NAME_LENGTH)
  ) {
    return { ok: false, error: "Invalid state name." };
  }

  let fields: Record<
    "parentContentHtml" | "stateIntroHtml" | "stateStaticHtml" | "cityIntroHtml" | "cityStaticHtml",
    string | undefined
  >;
  try {
    fields = {
      parentContentHtml: readSourceField(record, "parentContentHtml"),
      stateIntroHtml: readSourceField(record, "stateIntroHtml"),
      stateStaticHtml: readSourceField(record, "stateStaticHtml"),
      cityIntroHtml: readSourceField(record, "cityIntroHtml"),
      cityStaticHtml: readSourceField(record, "cityStaticHtml"),
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Invalid AI generation request.",
    };
  }

  const hasSource = Object.values(fields).some((field) => Boolean(field?.trim()));
  if (!hasSource) {
    return { ok: false, error: "Add Parent, State, or City content before generating copy." };
  }

  return {
    ok: true,
    input: {
      areaPart,
      cityName: cityName || undefined,
      stateName: typeof rawStateName === "string" ? rawStateName.trim() : undefined,
      ...fields,
      minWords: normalizeAltIntroMinWords(record.minWords ?? DEFAULT_ALT_INTRO_MIN_WORDS),
    },
  };
}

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
    .slice(0, 20000);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function plainTextToHtml(text: string): string {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " ").trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
    .join("");
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

export function buildAiAlternateIntroPrompt(input: AiAlternateIntroInput): AiAlternateIntroPrompt {
  const minWords = normalizeAltIntroMinWords(input.minWords);
  const areaLabel = GEO_AREA_LABELS[input.areaPart] ?? input.areaPart ?? "Local";
  const target =
    input.cityName && input.stateName
      ? `${input.cityName}, ${input.stateName}`
      : input.cityName || input.stateName || "the selected state";
  const sourceText = [
    input.cityIntroHtml && `City intro:\n${htmlToPlainText(input.cityIntroHtml)}`,
    input.parentContentHtml && `Parent page content:\n${htmlToPlainText(input.parentContentHtml)}`,
    input.stateIntroHtml && `State intro:\n${htmlToPlainText(input.stateIntroHtml)}`,
    input.cityStaticHtml && `City static content:\n${htmlToPlainText(input.cityStaticHtml)}`,
    input.stateStaticHtml && `State static content:\n${htmlToPlainText(input.stateStaticHtml)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
  const businessContext = [
    input.companyName && `Business: ${input.companyName}`,
    input.companyDescription && `Business description: ${input.companyDescription}`,
    `Brand voice:\n${formatBrandVoiceForPrompt(input.brandVoice)}`,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    system: [
      "You write natural, useful local landing-page copy for a directory website.",
      "Use the parent content as the subject-matter foundation, and use state/city content as the strongest available local evidence. Make the intro genuinely useful for the selected place, not merely a rewrite with the place name inserted.",
      "Only make local claims supported by supplied location-specific content. The place name alone is not evidence; do not invent local services, resources, statistics, laws, prices, availability, credentials, reviews, or claims.",
      "If the supplied content has no local facts, keep the intro appropriately general and do not pretend to have local knowledge.",
      "Follow the supplied Business Brand Voice guidance without introducing unsupported business claims.",
      "Never mention a CMS, an admin page, a parent page, a main GeoCategory page, a prompt, or that the copy was generated.",
      `Write at least ${minWords} words, aiming for ${minWords + 30} to ${minWords + 90} words so it reads naturally to a person.`,
      "Write 2 to 4 short paragraphs of plain prose. No headings, no bullet points, no markdown, no HTML.",
      "Preserve these tokens exactly wherever they fit naturally: {{region}}, {{in region}}, {{around region}}, {{near region}}, {{of region}}, {{from region}}, {{in the region area}}, {{from the region area}}, {{regionurlpart}}, {{region2inject}}, {{catName}}, {{in catName}}, {{subcat}}, {{subcattext}}.",
      "Include {{region}} and {{catName}} at least once. Do not replace tokens with hardcoded place names.",
    ].join(" "),
    user: [
      input.cityName
        ? `Write an alternate intro for the exact city page of ${target}. Make it genuinely useful for this city using only supplied local evidence, rather than inserting the city name into generic copy.`
        : input.areaPart === "ALL"
          ? `Write a statewide intro for the State Page of ${target}. {{region}} will be replaced with the state name, so preserve the tokens and write natural statewide copy.`
          : `Write an alternate intro for city pages in ${target} within the ${areaLabel} geographical area.`,
      input.areaPart === "ALL" && !input.cityName
        ? "{{region}} will be replaced with the actual state name when the page renders; preserve tokens and use statewide framing."
        : "{{region}} will be replaced with the actual city name when the page renders; preserve tokens and use natural local phrasing.",
      "The copy must stay focused on the topic of the source content below and be useful to someone searching locally.",
      "",
      "Business and brand voice:",
      businessContext || "No business context provided.",
      "",
      "Source content:",
      sourceText || "No source content supplied.",
    ].join("\n"),
  };
}

export function normalizeAiAlternateIntro(rawText: string): AiAlternateIntroOutput {
  const text = rawText.trim();
  const html = plainTextToHtml(text);
  return { html, wordCount: countWords(text) };
}

export function validateAiAlternateIntro(
  rawText: string,
  minWordsInput: unknown = DEFAULT_ALT_INTRO_MIN_WORDS,
): AiAlternateIntroValidation {
  const minWords = normalizeAltIntroMinWords(minWordsInput);
  const text = rawText.trim();
  if (!text) return { ok: false, error: "AI returned an empty response." };

  const lower = text.toLowerCase();
  const forbidden = FORBIDDEN_PHRASES.find((phrase) => lower.includes(phrase));
  if (forbidden) {
    return { ok: false, error: "AI copy mentioned admin/parent-page language. Rewrite without that wording." };
  }

  const missing = REQUIRED_TOKENS.filter((token) => !text.includes(token));
  if (missing.length) {
    return { ok: false, error: `AI copy is missing required tokens: ${missing.join(", ")}.` };
  }

  const output = normalizeAiAlternateIntro(text);
  if (output.wordCount < minWords) {
    return {
      ok: false,
      error: `AI copy is only ${output.wordCount} words. Rewrite with at least ${minWords} words.`,
    };
  }

  return { ok: true, output };
}
