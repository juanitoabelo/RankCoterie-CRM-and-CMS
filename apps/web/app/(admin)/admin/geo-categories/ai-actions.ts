"use server";

import { requireSection } from "@/modules/auth";
import {
  buildAiAlternateIntroPrompt,
  validateAiAlternateIntro,
  validateAiAlternateIntroInput,
  type AiAlternateIntroResult,
} from "@/lib/admin/geo-category-alt-intro-ai";
import {
  buildAiCanonicalFaqPrompt,
  normalizeBrandVoice,
  parseAiCanonicalFaq,
  validateAiCanonicalFaqInput,
  type AiCanonicalFaqResult,
} from "@/lib/admin/geo-category-faq-ai";
import {
  buildAiGeoCategoryParentPrompt,
  getRelevantCompetitorRankingTopics,
  normalizeAiGeoCategoryParentContent,
  validateAiGeoCategoryParentInput,
  type AiGeoCategoryParentResult,
} from "@/lib/admin/geo-category-parent-ai";
import { getAltIntroMinWords } from "@/lib/admin/general-settings";
import { generateAiText } from "@/modules/ai/client";
import { prisma, TENANT_ID } from "@/modules/shared";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 12;
const recentRequests = new Map<string, number[]>();
const COMPETITOR_RANKINGS_LOOKBACK_DAYS = 180;

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (recentRequests.get(userId) ?? []).filter(
    (timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS,
  );

  if (recentRequests.size > 1000) {
    for (const [key, timestamps] of recentRequests) {
      if (!timestamps.some((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS)) {
        recentRequests.delete(key);
      }
    }
  }

  if (recent.length >= RATE_LIMIT_MAX) {
    recentRequests.set(userId, recent);
    return true;
  }

  recent.push(now);
  recentRequests.set(userId, recent);
  return false;
}

async function runAlternateIntroGeneration(input: unknown): Promise<AiAlternateIntroResult> {
  const actor = await requireSection("categories");

  if (isRateLimited(actor.id)) {
    return { ok: false, error: "Too many AI generation requests. Please wait a minute and try again." };
  }

  const inputValidation = validateAiAlternateIntroInput(input);
  if (!inputValidation.ok) return { ok: false, error: inputValidation.error };

  const altIntroMinWords = await getAltIntroMinWords();
  let prompt: ReturnType<typeof buildAiAlternateIntroPrompt>;
  try {
    const company = await prisma.company.findUnique({
      where: { tenantId: TENANT_ID },
      select: { name: true, description: true, brandVoice: true },
    });
    prompt = buildAiAlternateIntroPrompt({
      ...inputValidation.input,
      minWords: altIntroMinWords,
      companyName: company?.name,
      companyDescription: company?.description,
      brandVoice: normalizeBrandVoice(company?.brandVoice),
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? `Could not load Business Brand Voice: ${error.message}` : "Could not load Business Brand Voice.",
    };
  }

  const request = async (revisionRequest?: string) => {
    const result = await generateAiText({
      system: prompt.system,
      user: revisionRequest
        ? `${prompt.user}\n\nRevision request: ${revisionRequest}`
        : prompt.user,
      maxTokens: 2400,
      timeoutMs: 60000,
    });
    return result.text;
  };

  let generatedText: string;
  try {
    generatedText = await request();
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "AI generation failed. Check the provider configuration and try again.",
    };
  }

  let outputValidation = validateAiAlternateIntro(generatedText, altIntroMinWords);
  if (!outputValidation.ok) {
    let revisedText: string;
    try {
      revisedText = await request(outputValidation.error);
    } catch {
      return { ok: false, error: "AI revision failed. Try again." };
    }
    outputValidation = validateAiAlternateIntro(revisedText, altIntroMinWords);
  }
  if (!outputValidation.ok) return { ok: false, error: outputValidation.error };

  return { ok: true, html: outputValidation.output.html, wordCount: outputValidation.output.wordCount };
}

export async function generateAlternateIntroWithAi(
  input: unknown,
): Promise<AiAlternateIntroResult> {
  return runAlternateIntroGeneration(input);
}

export async function generateCityAlternateIntroWithAi(
  input: unknown,
): Promise<AiAlternateIntroResult> {
  return runAlternateIntroGeneration(input);
}

export async function generateGeoCategoryParentContentWithAi(
  input: unknown,
): Promise<AiGeoCategoryParentResult> {
  const actor = await requireSection("categories");
  if (isRateLimited(`${actor.id}:parent`)) {
    return { ok: false, error: "Too many AI generation requests. Please wait a minute and try again." };
  }

  const validation = validateAiGeoCategoryParentInput(input);
  if (!validation.ok) return { ok: false, error: validation.error };

  try {
    const rankingLookback = new Date(Date.now() - COMPETITOR_RANKINGS_LOOKBACK_DAYS * 24 * 60 * 60 * 1000);
    const categoryTerms = [
      ...new Set(
        validation.input.categoryTitle
          .toLowerCase()
          .split(/[^a-z0-9]+/)
          .filter((term) => term.length > 2 && !["and", "for", "the", "with", "from", "near"].includes(term)),
      ),
    ];
    const relatedCategoryFilter = categoryTerms.length
      ? {
          OR: categoryTerms.flatMap((term) => [
            { title: { contains: term, mode: "insensitive" as const } },
            { description: { contains: term, mode: "insensitive" as const } },
          ]),
        }
      : {};
    const [company, existingPages, competitorRankings] = await Promise.all([
      prisma.company.findUnique({
        where: { tenantId: TENANT_ID },
        select: { name: true, description: true, brandVoice: true },
      }),
      prisma.category.findMany({
        where: {
          tenantId: TENANT_ID,
          ...(validation.input.categoryId ? { id: { not: validation.input.categoryId } } : {}),
          ...relatedCategoryFilter,
        },
        orderBy: { title: "asc" },
        take: 100,
        select: { title: true, description: true },
      }),
      prisma.competitorRankingDaily.findMany({
        where: {
          tenantId: TENANT_ID,
          date: { gte: rankingLookback },
          position: { not: null },
        },
        orderBy: { date: "desc" },
        take: 500,
        select: { keyword: true, position: true },
      }),
    ]);

    const prompt = buildAiGeoCategoryParentPrompt({
      ...validation.input,
      existingGeoCategoryPages: existingPages,
      competitorRankingTopics: getRelevantCompetitorRankingTopics(
        competitorRankings,
        validation.input.categoryTitle,
      ),
      companyName: company?.name,
      companyDescription: company?.description,
      brandVoice: normalizeBrandVoice(company?.brandVoice),
    });
    const result = await generateAiText({
      system: prompt.system,
      user: prompt.user,
      maxTokens: 2400,
      timeoutMs: 60000,
    });
    const html = normalizeAiGeoCategoryParentContent(result.text);
    if (!html) return { ok: false, error: "AI returned empty parent content. Please try again." };
    return { ok: true, html };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "AI parent content generation failed.",
    };
  }
}

export async function generateCanonicalGeoCategoryFaqWithAi(
  input: unknown,
): Promise<AiCanonicalFaqResult> {
  const actor = await requireSection("categories");
  if (isRateLimited(`${actor.id}:faq`)) {
    return { ok: false, error: "Too many AI generation requests. Please wait a minute and try again." };
  }

  const validation = validateAiCanonicalFaqInput(input);
  if (!validation.ok) return { ok: false, error: validation.error };

  const company = await prisma.company.findUnique({
    where: { tenantId: TENANT_ID },
    select: { name: true, description: true, brandVoice: true },
  });

  const prompt = buildAiCanonicalFaqPrompt({
    ...validation.input,
    companyName: company?.name ?? validation.input.companyName,
    companyDescription: company?.description ?? validation.input.companyDescription,
    brandVoice: normalizeBrandVoice(company?.brandVoice) ?? validation.input.brandVoice,
  });

  const request = async (revision?: string) => {
    const result = await generateAiText({
      system: prompt.system,
      user: revision ? `${prompt.user}\n\nRevision request: ${revision}` : prompt.user,
      maxTokens: 1800,
      timeoutMs: 60000,
    });
    return result.text;
  };

  try {
    const text = await request();
    let parsed = parseAiCanonicalFaq(text);
    if (!parsed.ok) {
      const revised = await request(parsed.error);
      parsed = parseAiCanonicalFaq(revised);
    }
    return parsed;
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "AI FAQ generation failed.",
    };
  }
}
