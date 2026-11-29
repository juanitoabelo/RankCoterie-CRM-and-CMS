import { hasGeoRegionToken } from "@/lib/seo/geo-tokens";
import {
  countWordsFromHtml,
  DEFAULT_ALT_INTRO_MIN_WORDS,
  normalizeAltIntroMinWords,
} from "./geo-category-alt-intro";

export interface AlternateIntroValidationRow {
  state: string;
  areaPart: string;
  customText: string;
}

export interface CityAlternateIntroValidationRow {
  regionId: string;
  customText: string;
}

export type GeoCategoryValidation = { ok: true } | { ok: false; error: string };

const CATEGORY_TOKEN_PATTERN = /\{\{\s*catName\s*\}\}/i;
const NEAR_DUPLICATE_LIMIT = 0.92;

function normalizeForFingerprint(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\{\{\s*[^{}]+\s*\}\}/gi, " token ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fingerprintShingles(html: string): Set<string> {
  const words = normalizeForFingerprint(html).split(" ").filter(Boolean);
  const size = 5;
  if (words.length < size) return new Set(words);
  const shingles = new Set<string>();
  for (let index = 0; index <= words.length - size; index += 1) {
    shingles.add(words.slice(index, index + size).join(" "));
  }
  return shingles;
}

export function alternateIntroFingerprint(html: string): string {
  const normalized = normalizeForFingerprint(html);
  let hash = 2166136261;
  for (let index = 0; index < normalized.length; index += 1) {
    hash ^= normalized.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function alternateIntroSimilarity(left: string, right: string): number {
  const leftShingles = fingerprintShingles(left);
  const rightShingles = fingerprintShingles(right);
  if (leftShingles.size === 0 && rightShingles.size === 0) return 0;
  let shared = 0;
  for (const shingle of leftShingles) {
    if (rightShingles.has(shingle)) shared += 1;
  }
  return shared / (leftShingles.size + rightShingles.size - shared);
}

type LabeledIntroRow = { label: string; customText: string };

function validateIntroRows(
  rows: LabeledIntroRow[],
  minWordsInput: unknown = DEFAULT_ALT_INTRO_MIN_WORDS,
): GeoCategoryValidation {
  const minWords = normalizeAltIntroMinWords(minWordsInput);
  const seen = new Map<string, string>();
  const accepted: LabeledIntroRow[] = [];

  for (const row of rows) {
    const wordCount = countWordsFromHtml(row.customText);
    if (wordCount < minWords) {
      return {
        ok: false,
        error: `Alternate intro for ${row.label} is only ${wordCount} words. Add at least ${minWords} words.`,
      };
    }

    if (!hasGeoRegionToken(row.customText) || !CATEGORY_TOKEN_PATTERN.test(row.customText)) {
      return {
        ok: false,
        error: `Alternate intro for ${row.label} must include a {{region}} token and {{catName}}.`,
      };
    }

    const fingerprint = alternateIntroFingerprint(row.customText);
    const duplicate = seen.get(fingerprint);
    if (duplicate) {
      return {
        ok: false,
        error: `Alternate intro for ${row.label} duplicates ${duplicate}. Give each region unique copy.`,
      };
    }

    const nearDuplicate = accepted.find(
      (other) => alternateIntroSimilarity(other.customText, row.customText) > NEAR_DUPLICATE_LIMIT,
    );
    if (nearDuplicate) {
      return {
        ok: false,
        error: `Alternate intro for ${row.label} is too similar to ${nearDuplicate.label}. Give each region unique copy.`,
      };
    }

    seen.set(fingerprint, row.label);
    accepted.push(row);
  }

  return { ok: true };
}

export function validateAlternateIntroRows(
  rows: AlternateIntroValidationRow[],
  minWordsInput: unknown = DEFAULT_ALT_INTRO_MIN_WORDS,
): GeoCategoryValidation {
  return validateIntroRows(
    rows.map((row) => ({ label: `${row.state} / ${row.areaPart}`, customText: row.customText })),
    minWordsInput,
  );
}

export function validateCityAlternateIntroRows(
  rows: CityAlternateIntroValidationRow[],
  minWordsInput: unknown = DEFAULT_ALT_INTRO_MIN_WORDS,
): GeoCategoryValidation {
  return validateIntroRows(
    rows.map((row) => ({ label: `city ${row.regionId}`, customText: row.customText })),
    minWordsInput,
  );
}

export function validateAllAlternateIntroRows(
  altRows: AlternateIntroValidationRow[],
  cityRows: CityAlternateIntroValidationRow[],
  minWordsInput: unknown = DEFAULT_ALT_INTRO_MIN_WORDS,
): GeoCategoryValidation {
  return validateIntroRows(
    [
      ...altRows.map((row) => ({
        label: `${row.state} / ${row.areaPart}`,
        customText: row.customText,
      })),
      ...cityRows.map((row) => ({
        label: `city ${row.regionId}`,
        customText: row.customText,
      })),
    ],
    minWordsInput,
  );
}

export function validateGeoCategorySeoFields(fields: {
  seoTitle: string | null;
  metaDesc: string | null;
}): GeoCategoryValidation {
  if (fields.seoTitle && !hasGeoRegionToken(fields.seoTitle)) {
    return { ok: false, error: "SEO title must include a {{region}} token so region pages are unique." };
  }
  if (fields.metaDesc && !hasGeoRegionToken(fields.metaDesc)) {
    return {
      ok: false,
      error: "Meta description must include a {{region}} token so region pages are unique.",
    };
  }
  return { ok: true };
}
