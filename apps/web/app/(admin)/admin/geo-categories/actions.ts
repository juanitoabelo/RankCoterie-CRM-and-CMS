"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { getAltIntroMinWords } from "@/lib/admin/general-settings";
import { extractAssetId } from "@/lib/admin/geo-category-import";
import { revalidateGeoCategoryPages } from "@/lib/seo/geoRevalidation";
import {
  validateAllAlternateIntroRows,
  validateAlternateIntroRows,
  validateCityAlternateIntroRows,
  validateGeoCategorySeoFields,
} from "@/lib/admin/geo-category-content-validation";
import { requireSection, requireUser } from "@/modules/auth";
import { TENANT_ID } from "@/modules/shared";
import { saveCustomFieldValues } from "../custom-fields/actions";

export type ActionResult = { ok: true } | { ok: false; error: string };

const GEO_SORTABLE = ["title", "slug", "status"] as const;

export type GeoCategoryListFilter = {
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
  dir?: "asc" | "desc";
};

/** Paginated geo-category list — search/sort run in the database. */
export async function listGeoCategories(filter: GeoCategoryListFilter = {}) {
  await requireSection("categories");
  const { q = "", page = 1, pageSize = 25, sort = "", dir = "asc" } = filter;

  const where: Record<string, unknown> = { tenantId: TENANT_ID };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
    ];
  }

  const field = (GEO_SORTABLE as readonly string[]).includes(sort) ? sort : null;
  const orderBy: Prisma.CategoryOrderByWithRelationInput[] = field
    ? ([{ [field]: dir }, { id: "asc" }] as Prisma.CategoryOrderByWithRelationInput[])
    : [{ title: "asc" }, { id: "asc" }];

  // Description/SEO blobs stay in the DB — the table only needs titles,
  // slugs and the three image slots.
  const [items, total] = await Promise.all([
    prisma.category.findMany({
      where,
      orderBy,
      skip: (Math.max(1, page) - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        images: {
          orderBy: { order: "asc" },
          select: { position: true, imageAssetId: true },
        },
      },
    }),
    prisma.category.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getGeoCategory(id: string) {
  await requireSection("categories");
  return prisma.category.findFirst({
    where: { id, tenantId: TENANT_ID },
    include: {
      images: {
        orderBy: { order: "asc" },
        include: { imageAsset: { select: { id: true, mimeType: true } } },
      },
      regionContent: {
        orderBy: [{ state: "asc" }, { areaPart: "asc" }],
        select: { state: true, areaPart: true, customText: true, faq: true },
      },
      cityIntros: {
        orderBy: { regionId: "asc" },
        select: { regionId: true, customText: true, faq: true },
      },
      contentSections: { select: { id: true } },
      authorUser: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  });
}

/** Active users eligible to be assigned as author on a GeoCategory. */
export async function getGeoCategoryAuthorOptions() {
  await requireSection("categories");
  const [actor, users] = await Promise.all([
    requireUser(),
    prisma.user.findMany({
      where: {
        tenantId: TENANT_ID,
        active: true,
        roles: { some: { role: { in: ["SUPER_ADMIN", "ADMIN", "EDITOR", "MARKETING"] } } },
      },
      select: { id: true, firstName: true, lastName: true, email: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }, { email: "asc" }],
    }),
  ]);
  return { actor, users };
}

export async function getGeoCategoryOptions() {
  await requireSection("categories");
  const [categories, regions] = await Promise.all([
    prisma.category.findMany({
      where: { tenantId: TENANT_ID },
      orderBy: { title: "asc" },
      select: { id: true, title: true },
    }),
    prisma.region.findMany({
      where: { tenantId: TENANT_ID },
      orderBy: { slug: "asc" },
      select: { id: true, slug: true, city: true, state: true },
    }),
  ]);
  return { categories, regions };
}

const AREA_PARTS = ["ALL", "NORTHERN", "SOUTHERN", "EASTERN", "WESTERN", "CENTRAL"] as const;

type FaqRow = { q: string; a: string };
type AltRow = { state: string; areaPart: (typeof AREA_PARTS)[number]; customText: string; faq: FaqRow[] };
type CityAltRow = { regionId: string; customText: string; faq: FaqRow[] };

function parseFaqRows(formData: FormData, prefix: string): { faq: FaqRow[]; error?: string } {
  const count = Number(formData.get(`${prefix}_count`) ?? 0) || 0;
  const faq: FaqRow[] = [];
  for (let i = 0; i < count; i++) {
    const q = String(formData.get(`${prefix}_q_${i}`) ?? "").trim();
    const a = String(formData.get(`${prefix}_a_${i}`) ?? "").trim();
    if (!q && !a) continue;
    if (!q || !a) return { faq: [], error: `Complete or remove FAQ question ${i + 1}.` };
    if (q.length > 500 || a.length > 4000) {
      return { faq: [], error: `FAQ question ${i + 1} exceeds the allowed length.` };
    }
    faq.push({ q, a });
  }
  return { faq };
}

function parseCanonicalFaq(formData: FormData): { faq: FaqRow[]; error?: string } {
  const parsed = parseFaqRows(formData, "canonicalFaq");
  if (parsed.error) return { faq: [], error: `Canonical FAQ: ${parsed.error}` };
  return parsed;
}

type GeoCategoryImageInput = { rawAssetId: string | null; position: string };
type GeoCategoryImageRow = { imageAssetId: string; position: string; isPrimary: boolean };

async function resolveGeoCategoryImages(
  inputs: GeoCategoryImageInput[],
): Promise<{ ok: true; images: GeoCategoryImageRow[] } | { ok: false; error: string }> {
  const candidates = inputs.map((input) => ({
    position: input.position,
    imageAssetId: input.rawAssetId ? extractAssetId(input.rawAssetId) : "",
  }));
  const ids = [...new Set(candidates.map((c) => c.imageAssetId).filter(Boolean))];
  if (!ids.length) return { ok: true, images: [] };

  const assets = await prisma.asset.findMany({
    where: { tenantId: TENANT_ID, id: { in: ids } },
    select: { id: true },
  });
  const validIds = new Set(assets.map((a) => a.id));
  const invalid = candidates.find((c) => c.imageAssetId && !validIds.has(c.imageAssetId));
  if (invalid) {
    return {
      ok: false,
      error: "One or more selected images are no longer in the Media Library. Choose the images again and save.",
    };
  }

  return {
    ok: true,
    images: candidates
      .filter((c) => c.imageAssetId)
      .map((c) => ({
        imageAssetId: c.imageAssetId,
        position: c.position,
        isPrimary: c.position === "PRIMARY",
      })),
  };
}

type SeoFields = {
  seoTitle: string | null;
  metaDesc: string | null;
  metaKeywords: string; // JSON array, stored as text (Page content type parity)
  focusKeyphrase: string | null;
  ogImage: string | null;
  canonicalUrl: string | null;
  robotsIndex: boolean;
  robotsFollow: boolean;
  jsonSchema: string | null;
};

/** Parse the SeoFields (SEO / Advanced / Schema tabs) out of the form. */
function parseSeoFields(formData: FormData): { seo: SeoFields } | { error: string } {
  const jsonSchema = String(formData.get("jsonSchema") ?? "").trim() || null;
  if (jsonSchema) {
    try {
      JSON.parse(jsonSchema);
    } catch {
      return { error: "Schema: JSON-LD must be valid JSON." };
    }
  }

  const rawKeywords = String(formData.get("metaKeywords") ?? "[]").trim() || "[]";
  let keywords: string[];
  try {
    const parsed = JSON.parse(rawKeywords);
    if (!Array.isArray(parsed)) throw new Error("not an array");
    keywords = parsed.map(String);
  } catch {
    return { error: "SEO: meta keywords must be a valid list." };
  }

  const seoTitle = String(formData.get("seoTitle") ?? "").trim() || null;
  const metaDesc = String(formData.get("metaDesc") ?? "").trim() || null;
  const seoValidation = validateGeoCategorySeoFields({ seoTitle, metaDesc });
  if (!seoValidation.ok) return { error: seoValidation.error };

  const robotsIndexRaw = formData.get("robotsIndex");
  const robotsFollowRaw = formData.get("robotsFollow");
  return {
    seo: {
      seoTitle,
      metaDesc,
      metaKeywords: JSON.stringify(keywords),
      focusKeyphrase: String(formData.get("focusKeyphrase") ?? "").trim() || null,
      ogImage: String(formData.get("ogImage") ?? "").trim() || null,
      canonicalUrl: String(formData.get("canonicalUrl") ?? "").trim() || null,
      robotsIndex: robotsIndexRaw === null ? true : robotsIndexRaw === "true",
      robotsFollow: robotsFollowRaw === null ? true : robotsFollowRaw === "true",
      jsonSchema,
    },
  };
}

function parseSectionIds(formData: FormData): string[] {
  return Array.from(new Set(formData.getAll("sectionIds").map((v) => String(v).trim()).filter(Boolean)));
}

function parseAltRows(formData: FormData, minWords: number): { rows: AltRow[]; error?: string } {
  const altCount = Number(formData.get("altCount") ?? 0) || 0;
  const rows: AltRow[] = [];
  for (let i = 0; i < altCount; i++) {
    const state = String(formData.get(`altState_${i}`) ?? "").trim();
    const areaPart = String(formData.get(`altArea_${i}`) ?? "").trim().toUpperCase();
    const customText = String(formData.get(`altContent_${i}`) ?? "").trim();
    const parsedFaq = parseFaqRows(formData, `altFaq_${i}`);
    if (parsedFaq.error) return { rows: [], error: `Alternate intro row ${i + 1}: ${parsedFaq.error}` };
    if (!state && !areaPart && !customText && parsedFaq.faq.length === 0) continue;
    if (!state || !areaPart || !customText) {
      return { rows: [], error: `Complete or remove alternate intro row ${i + 1}.` };
    }
    if (!(AREA_PARTS as readonly string[]).includes(areaPart)) {
      return { rows: [], error: `Invalid geographical area on alternate intro row ${i + 1}.` };
    }
    rows.push({ state, areaPart: areaPart as (typeof AREA_PARTS)[number], customText, faq: parsedFaq.faq });
  }
  const comboKeys = new Set<string>();
  for (const row of rows) {
    const key = `${row.state}|${row.areaPart}`;
    if (comboKeys.has(key)) {
      return { rows: [], error: `Duplicate alternate intro for ${row.state} / ${row.areaPart}.` };
    }
    comboKeys.add(key);
  }
  const validation = validateAlternateIntroRows(rows, minWords);
  if (!validation.ok) return { rows: [], error: validation.error };
  return { rows };
}

async function findUnknownState(rows: AltRow[]): Promise<string | null> {
  if (!rows.length) return null;
  const validStates = await prisma.region.findMany({
    where: { tenantId: TENANT_ID, city: null },
    select: { state: true },
  });
  const stateSet = new Set(validStates.map((r) => r.state));
  const invalid = rows.find((r) => !stateSet.has(r.state));
  return invalid ? `Unknown state "${invalid.state}" on an alternate intro.` : null;
}

function parseCityAltRows(formData: FormData, minWords: number): { rows: CityAltRow[]; error?: string } {
  const cityAltCount = Number(formData.get("cityAltCount") ?? 0) || 0;
  const rows: CityAltRow[] = [];
  for (let i = 0; i < cityAltCount; i++) {
    const regionId = String(formData.get(`cityAltRegion_${i}`) ?? "").trim();
    const customText = String(formData.get(`cityAltContent_${i}`) ?? "").trim();
    const parsedFaq = parseFaqRows(formData, `cityFaq_${i}`);
    if (parsedFaq.error) return { rows: [], error: `Per-city intro row ${i + 1}: ${parsedFaq.error}` };
    if (!regionId && !customText && parsedFaq.faq.length === 0) continue;
    if (!regionId || !customText) {
      return { rows: [], error: `Complete or remove per-city alternate intro row ${i + 1}.` };
    }
    rows.push({ regionId, customText, faq: parsedFaq.faq });
  }
  const regionIds = new Set<string>();
  for (const row of rows) {
    if (regionIds.has(row.regionId)) {
      return { rows: [], error: `Duplicate per-city alternate intro for region ${row.regionId}.` };
    }
    regionIds.add(row.regionId);
  }
  const validation = validateCityAlternateIntroRows(rows, minWords);
  if (!validation.ok) return { rows: [], error: validation.error };
  return { rows };
}

async function findUnknownCityRegion(
  rows: CityAltRow[],
  altRows: AltRow[],
  minWords: number,
): Promise<string | null> {
  const validation = validateAllAlternateIntroRows(altRows, rows, minWords);
  if (!validation.ok) return validation.error;
  if (!rows.length) return null;
  const valid = await prisma.region.findMany({
    where: { tenantId: TENANT_ID, city: { not: null }, id: { in: rows.map((r) => r.regionId) } },
    select: { id: true },
  });
  const validIds = new Set(valid.map((r) => r.id));
  const invalid = rows.find((r) => !validIds.has(r.regionId));
  return invalid ? `Unknown city region "${invalid.regionId}" on a per-city alternate intro.` : null;
}

export async function getGeoCategoryFormOptions(categoryId?: string) {
  await requireSection("categories");
  const [sections, stateRegions, cityRegions, regionWidgets] = await Promise.all([
    prisma.section.findMany({
      where: categoryId
        ? { tenantId: TENANT_ID, OR: [{ categoryId: null }, { categoryId }] }
        : { tenantId: TENANT_ID, categoryId: null },
      orderBy: [{ order: "asc" }, { title: "asc" }],
      select: { id: true, title: true, status: true },
    }),
    prisma.region.findMany({
      where: { tenantId: TENANT_ID, city: null },
      orderBy: { state: "asc" },
      distinct: ["state"],
      select: { state: true, stateFull: true },
    }),
    prisma.region.findMany({
      where: { tenantId: TENANT_ID, city: { not: null } },
      orderBy: [{ state: "asc" }, { city: "asc" }],
      select: { id: true, state: true, stateFull: true, city: true, slug: true, areaPart: true },
    }),
    prisma.regionWidget.findMany({
      where: { tenantId: TENANT_ID },
      orderBy: { position: "asc" },
      select: { id: true, title: true, tokenName: true },
    }),
  ]);
  return { sections, states: stateRegions, cityRegions, regionWidgets };
}

export async function createGeoCategory(formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("categories");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const stateInit = String(formData.get("stateInit") ?? "").trim() || null;
  const stateDesc = String(formData.get("stateDesc") ?? "").trim() || null;
  const cityInit = String(formData.get("cityInit") ?? "").trim() || null;
  const cityDesc = String(formData.get("cityDesc") ?? "").trim() || null;

  const parentImageAssetId = String(formData.get("parentImageAssetId") ?? "").trim() || null;
  const stateImageAssetId = String(formData.get("stateImageAssetId") ?? "").trim() || null;
  const cityImageAssetId = String(formData.get("cityImageAssetId") ?? "").trim() || null;

  const authorId = String(formData.get("authorId") ?? "").trim() || actor.id;

  if (!title) return { ok: false, error: "Title is required." };
  if (!slug) return { ok: false, error: "Slug is required." };

  const sectionIds = parseSectionIds(formData);
  const altIntroMinWords = await getAltIntroMinWords();
  const parsedAlt = parseAltRows(formData, altIntroMinWords);
  if (parsedAlt.error) return { ok: false, error: parsedAlt.error };
  const altRows = parsedAlt.rows;
  const parsedCity = parseCityAltRows(formData, altIntroMinWords);
  if (parsedCity.error) return { ok: false, error: parsedCity.error };
  const cityRows = parsedCity.rows;
  const parsedCanonicalFaq = parseCanonicalFaq(formData);
  if (parsedCanonicalFaq.error) return { ok: false, error: parsedCanonicalFaq.error };

  const parsedSeo = parseSeoFields(formData);
  if ("error" in parsedSeo) return { ok: false, error: parsedSeo.error };

  try {
    const unknownState = await findUnknownState(altRows);
    if (unknownState) return { ok: false, error: unknownState };
    const unknownCity = await findUnknownCityRegion(cityRows, altRows, altIntroMinWords);
    if (unknownCity) return { ok: false, error: unknownCity };
    const resolvedImages = await resolveGeoCategoryImages([
      { rawAssetId: parentImageAssetId, position: "PRIMARY" },
      { rawAssetId: stateImageAssetId, position: "STATE" },
      { rawAssetId: cityImageAssetId, position: "CITY" },
    ]);
    if (!resolvedImages.ok) return { ok: false, error: resolvedImages.error };

    let eligibleSections: { id: string }[] = [];
    if (sectionIds.length) {
      eligibleSections = await prisma.section.findMany({
        where: { id: { in: sectionIds }, tenantId: TENANT_ID, categoryId: null },
        select: { id: true },
      });
      if (eligibleSections.length !== sectionIds.length) {
        return { ok: false, error: "Some selected sections are no longer available." };
      }
    }

    const authorUser = await prisma.user.findUnique({
      where: { id: authorId, tenantId: TENANT_ID },
      select: { firstName: true, lastName: true },
    });
    const authorName =
      `${authorUser?.firstName ?? ""} ${authorUser?.lastName ?? ""}`.trim() || null;

    const row = await prisma.category.create({
      data: {
        tenantId: TENANT_ID,
        slug,
        title,
        description,
        stateInit,
        stateDesc,
        cityInit,
        cityDesc,
        faq: parsedCanonicalFaq.faq as unknown as Prisma.InputJsonValue,
        authorId,
        author: authorName,
        status: "LIVE",
        ...parsedSeo.seo,
      },
    });
    const customFields = await saveCustomFieldValues(
      "geo-category",
      row.id,
      String(formData.get("customFieldValues") ?? "{}"),
    );
    if (!customFields.ok) return customFields;

    if (altRows.length) {
      await prisma.categoryRegionContent.createMany({
        data: altRows.map((r) => ({
          categoryId: row.id,
          state: r.state,
          areaPart: r.areaPart,
          customText: r.customText,
          faq: r.faq as unknown as Prisma.InputJsonValue,
        })),
      });
    }
    if (cityRows.length) {
      await prisma.categoryCityIntro.createMany({
        data: cityRows.map((r) => ({
          tenantId: TENANT_ID,
          categoryId: row.id,
          regionId: r.regionId,
          customText: r.customText,
          faq: r.faq as unknown as Prisma.InputJsonValue,
        })),
      });
    }

    if (resolvedImages.images.length) {
      await prisma.categoryImage.createMany({
        data: resolvedImages.images.map((i) => ({ tenantId: TENANT_ID, categoryId: row.id, ...i })),
      });
    }

    if (eligibleSections.length) {
      await prisma.section.updateMany({
        where: { id: { in: eligibleSections.map((s) => s.id) }, tenantId: TENANT_ID, categoryId: null },
        data: { categoryId: row.id },
      });
    }

    await logAudit({
      action: "CATEGORY_CREATE",
      entity: "Category",
      entityId: row.id,
      meta: {
        slug,
        title,
        altIntroCount: altRows.length,
        cityAltIntroCount: cityRows.length,
        sectionIds: eligibleSections.map((s) => s.id),
      },
      actorId: actor.id,
    });
    revalidateGeoCategoryPages(slug);
    revalidatePath("/admin/geo-categories");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create geo category." };
  }
}

export async function createGeoCategoryForm(formData: FormData): Promise<void> {
  await createGeoCategory(formData);
}

export async function updateGeoCategory(id: string, formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("categories");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const stateInit = String(formData.get("stateInit") ?? "").trim() || null;
  const stateDesc = String(formData.get("stateDesc") ?? "").trim() || null;
  const cityInit = String(formData.get("cityInit") ?? "").trim() || null;
  const cityDesc = String(formData.get("cityDesc") ?? "").trim() || null;

  const parentImageAssetId = String(formData.get("parentImageAssetId") ?? "").trim() || null;
  const stateImageAssetId = String(formData.get("stateImageAssetId") ?? "").trim() || null;
  const cityImageAssetId = String(formData.get("cityImageAssetId") ?? "").trim() || null;

  const authorId = String(formData.get("authorId") ?? "").trim() || null;

  if (!title) return { ok: false, error: "Title is required." };
  if (!slug) return { ok: false, error: "Slug is required." };

  const sectionIds = parseSectionIds(formData);
  const altIntroMinWords = await getAltIntroMinWords();
  const parsedAlt = parseAltRows(formData, altIntroMinWords);
  if (parsedAlt.error) return { ok: false, error: parsedAlt.error };
  const altRows = parsedAlt.rows;
  const parsedCity = parseCityAltRows(formData, altIntroMinWords);
  if (parsedCity.error) return { ok: false, error: parsedCity.error };
  const cityRows = parsedCity.rows;
  const parsedCanonicalFaq = parseCanonicalFaq(formData);
  if (parsedCanonicalFaq.error) return { ok: false, error: parsedCanonicalFaq.error };

  const parsedSeo = parseSeoFields(formData);
  if ("error" in parsedSeo) return { ok: false, error: parsedSeo.error };

  try {
    const unknownState = await findUnknownState(altRows);
    if (unknownState) return { ok: false, error: unknownState };
    const unknownCity = await findUnknownCityRegion(cityRows, altRows, altIntroMinWords);
    if (unknownCity) return { ok: false, error: unknownCity };
    const resolvedImages = await resolveGeoCategoryImages([
      { rawAssetId: parentImageAssetId, position: "PRIMARY" },
      { rawAssetId: stateImageAssetId, position: "STATE" },
      { rawAssetId: cityImageAssetId, position: "CITY" },
    ]);
    if (!resolvedImages.ok) return { ok: false, error: resolvedImages.error };

    const existing = await prisma.category.findFirst({
      where: { id, tenantId: TENANT_ID },
      select: { slug: true },
    });

    let authorUser: { firstName: string | null; lastName: string | null } | null = null;
    if (authorId) {
      authorUser = await prisma.user.findUnique({
        where: { id: authorId, tenantId: TENANT_ID },
        select: { firstName: true, lastName: true },
      });
    }

    let eligibleSectionIds: string[] = [];
    if (sectionIds.length) {
      const eligible = await prisma.section.findMany({
        where: { id: { in: sectionIds }, tenantId: TENANT_ID, OR: [{ categoryId: null }, { categoryId: id }] },
        select: { id: true },
      });
      if (eligible.length !== sectionIds.length) {
        return { ok: false, error: "Some selected sections are no longer available." };
      }
      eligibleSectionIds = eligible.map((s) => s.id);
    }

    await prisma.category.update({
      where: { id },
      data: {
        slug,
        title,
        description,
        stateInit,
        stateDesc,
        cityInit,
        cityDesc,
        faq: parsedCanonicalFaq.faq as unknown as Prisma.InputJsonValue,
        ...(authorId
          ? {
              authorId,
              author:
                `${authorUser?.firstName ?? ""} ${authorUser?.lastName ?? ""}`.trim() || null,
            }
          : {}),
        ...parsedSeo.seo,
      },
    });
    const customFields = await saveCustomFieldValues(
      "geo-category",
      id,
      String(formData.get("customFieldValues") ?? "{}"),
    );
    if (!customFields.ok) return customFields;

    for (const { position, imageAssetId } of resolvedImages.images) {
      const existingImage = await prisma.categoryImage.findFirst({
        where: { tenantId: TENANT_ID, categoryId: id, position },
      });
      if (existingImage) {
        await prisma.categoryImage.update({ where: { id: existingImage.id }, data: { imageAssetId } });
      } else {
        await prisma.categoryImage.create({
          data: { tenantId: TENANT_ID, categoryId: id, imageAssetId, position, isPrimary: position === "PRIMARY" },
        });
      }
    }

    const keepKeys = new Set(altRows.map((r) => `${r.state}|${r.areaPart}`));
    const existingAlt = await prisma.categoryRegionContent.findMany({
      where: { categoryId: id },
      select: { id: true, state: true, areaPart: true },
    });
    for (const row of altRows) {
      await prisma.categoryRegionContent.upsert({
        where: { categoryId_state_areaPart: { categoryId: id, state: row.state, areaPart: row.areaPart } },
        create: {
          categoryId: id,
          state: row.state,
          areaPart: row.areaPart,
          customText: row.customText,
          faq: row.faq as unknown as Prisma.InputJsonValue,
        },
        update: { customText: row.customText, faq: row.faq as unknown as Prisma.InputJsonValue },
      });
    }
    const altIdsToDelete = existingAlt.filter((e) => !keepKeys.has(`${e.state}|${e.areaPart}`)).map((e) => e.id);
    if (altIdsToDelete.length) {
      await prisma.categoryRegionContent.deleteMany({ where: { id: { in: altIdsToDelete } } });
    }

    const keepCityRegionIds = new Set(cityRows.map((r) => r.regionId));
    const existingCity = await prisma.categoryCityIntro.findMany({
      where: { categoryId: id },
      select: { id: true, regionId: true },
    });
    for (const row of cityRows) {
      await prisma.categoryCityIntro.upsert({
        where: { categoryId_regionId: { categoryId: id, regionId: row.regionId } },
        create: {
          tenantId: TENANT_ID,
          categoryId: id,
          regionId: row.regionId,
          customText: row.customText,
          faq: row.faq as unknown as Prisma.InputJsonValue,
        },
        update: { customText: row.customText, faq: row.faq as unknown as Prisma.InputJsonValue },
      });
    }
    const cityIdsToDelete = existingCity
      .filter((e) => !keepCityRegionIds.has(e.regionId))
      .map((e) => e.id);
    if (cityIdsToDelete.length) {
      await prisma.categoryCityIntro.deleteMany({ where: { id: { in: cityIdsToDelete } } });
    }

    const currentlyAssigned = await prisma.section.findMany({
      where: { categoryId: id, tenantId: TENANT_ID },
      select: { id: true },
    });
    const assignedSet = new Set(currentlyAssigned.map((s) => s.id));
    const toAssign = eligibleSectionIds.filter((sid) => !assignedSet.has(sid));
    const toUnassign = currentlyAssigned.map((s) => s.id).filter((sid) => !sectionIds.includes(sid));
    if (toAssign.length) {
      await prisma.section.updateMany({
        where: { id: { in: toAssign }, tenantId: TENANT_ID, categoryId: null },
        data: { categoryId: id },
      });
    }
    if (toUnassign.length) {
      await prisma.section.updateMany({
        where: { id: { in: toUnassign }, tenantId: TENANT_ID, categoryId: id },
        data: { categoryId: null },
      });
    }

    await logAudit({
      action: "CATEGORY_UPDATE",
      entity: "Category",
      entityId: id,
      meta: {
        slug,
        title,
        altIntroCount: altRows.length,
        cityAltIntroCount: cityRows.length,
        sectionIds,
      },
      actorId: actor.id,
    });
    revalidateGeoCategoryPages([existing?.slug, slug].filter((value): value is string => Boolean(value)));
    revalidatePath("/admin/geo-categories");
    revalidatePath(`/admin/geo-categories/${id}/edit`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update geo category." };
  }
}

export async function updateGeoCategoryForm(id: string, formData: FormData): Promise<void> {
  await updateGeoCategory(id, formData);
}

export async function deleteGeoCategory(id: string): Promise<void> {
  await requireSection("categories");
  try {
    const existing = await prisma.category.findFirst({
      where: { id, tenantId: TENANT_ID },
      select: { slug: true },
    });
    await prisma.category.delete({ where: { id } });
    await logAudit({ action: "CATEGORY_DELETE", entity: "Category", entityId: id });
    if (existing?.slug) revalidateGeoCategoryPages(existing.slug);
    revalidatePath("/admin/geo-categories");
  } catch { /* category may have relations */ }
}

export async function deleteGeoCategoryForm(id: string): Promise<void> {
  await deleteGeoCategory(id);
}

export async function createGeoCategoryImage(formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("categories");
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const regionId = String(formData.get("regionId") ?? "").trim() || null;
  const imageAssetId = String(formData.get("imageAssetId") ?? "").trim();
  const position = String(formData.get("position") ?? "PRIMARY").trim() || "PRIMARY";

  if (!categoryId) return { ok: false, error: "Category is required." };
  if (!imageAssetId) return { ok: false, error: "Image is required." };

  try {
    const asset = await prisma.asset.findFirst({ where: { id: imageAssetId, tenantId: TENANT_ID } });
    if (!asset) return { ok: false, error: "Image asset not found." };

    const existing = await prisma.categoryImage.findFirst({
      where: { tenantId: TENANT_ID, categoryId, regionId: regionId || null, position },
    });

    if (existing) {
      await prisma.categoryImage.update({
        where: { id: existing.id },
        data: { imageAssetId },
      });
    } else {
      await prisma.categoryImage.create({
        data: { tenantId: TENANT_ID, categoryId, regionId: regionId || null, imageAssetId, position, isPrimary: position === "PRIMARY" },
      });
    }

    await logAudit({ action: "CATEGORY_IMAGE_CREATE", entity: "CategoryImage", entityId: categoryId, actorId: actor.id });
    revalidatePath("/admin/geo-categories");
    revalidatePath("/admin/geo-categories/images/new");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to save image." };
  }
}

export async function createGeoCategoryImageForm(formData: FormData): Promise<void> {
  await createGeoCategoryImage(formData);
}

export async function bulkCreateGeoCategoryImages(formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("categories");
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  if (!categoryId) return { ok: false, error: "Category is required." };

  const count = Number(formData.get("rowCount") ?? 0);
  const rows: { imageAssetId: string; position: string; titleAlt: string }[] = [];

  for (let i = 0; i < count; i++) {
    const assetId = String(formData.get(`imageAssetId_${i}`) ?? "").trim();
    const position = String(formData.get(`position_${i}`) ?? "STATE").trim();
    const titleAlt = String(formData.get(`titleAlt_${i}`) ?? "").trim();
    if (assetId) {
      rows.push({ imageAssetId: assetId, position, titleAlt });
    }
  }

  if (!rows.length) return { ok: false, error: "Upload at least one image." };

  try {
    const assets = await prisma.asset.findMany({
      where: { id: { in: rows.map((r) => r.imageAssetId) }, tenantId: TENANT_ID },
      select: { id: true },
    });
    if (assets.length !== rows.length) return { ok: false, error: "One or more images not found." };

    for (const row of rows) {
      const existing = await prisma.categoryImage.findFirst({
        where: { tenantId: TENANT_ID, categoryId, position: row.position },
      });
      if (existing) {
        await prisma.categoryImage.update({ where: { id: existing.id }, data: { imageAssetId: row.imageAssetId } });
      } else {
        await prisma.categoryImage.create({
          data: { tenantId: TENANT_ID, categoryId, imageAssetId: row.imageAssetId, position: row.position, isPrimary: row.position === "PRIMARY" },
        });
      }
    }

    await logAudit({ action: "CATEGORY_IMAGE_CREATE", entity: "CategoryImage", entityId: categoryId, actorId: actor.id, meta: { count: rows.length } });
    revalidatePath("/admin/geo-categories");
    revalidatePath("/admin/geo-categories/images/bulk");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to process bulk images." };
  }
}

export async function bulkCreateGeoCategoryImagesForm(formData: FormData): Promise<void> {
  await bulkCreateGeoCategoryImages(formData);
}

export async function deleteGeoCategoryImageForm(imageId: string): Promise<void> {
  const actor = await requireSection("categories");
  const id = imageId;
  try {
    await prisma.categoryImage.deleteMany({ where: { id, tenantId: TENANT_ID } });
    await logAudit({ action: "CATEGORY_IMAGE_DELETE", entity: "CategoryImage", entityId: id, actorId: actor.id });
    revalidatePath("/admin/geo-categories");
  } catch { /* ignore */ }
}
