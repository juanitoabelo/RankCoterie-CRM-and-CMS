"use server";

import { revalidatePath } from "next/cache";
import { ContentStatus } from "@prisma/client";
import { prisma } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { requireSection } from "@/modules/auth";
import { TENANT_ID } from "@/modules/shared";
import { saveCustomFieldValues } from "../custom-fields/actions";

export type ActionResult = { ok: true } | { ok: false; error: string };

function parseCategoryIds(formData: FormData): string[] {
  const ids = formData
    .getAll("categoryIds")
    .map((v) => String(v).trim())
    .filter(Boolean);
  const single = String(formData.get("categoryId") ?? "").trim();
  if (single) ids.push(single);
  return Array.from(new Set(ids));
}

function parseTagNames(formData: FormData): string[] {
  const raw = String(formData.get("tags") ?? "[]").trim();
  let parsed: unknown = [];
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = raw.split(",");
  }
  const values: unknown[] = Array.isArray(parsed) ? parsed : [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const value of values) {
    const name = String(value).replace(/\s+/g, " ").trim().slice(0, 60);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
  }
  return names;
}

function tagSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "tag";
}

async function resolveAuthor(
  authorId: string | null,
): Promise<{ ok: true; name: string | null } | { ok: false; error: string }> {
  if (!authorId) return { ok: true, name: null };
  const user = await prisma.user.findFirst({
    where: { id: authorId, tenantId: TENANT_ID, active: true },
    select: { firstName: true, lastName: true, email: true },
  });
  if (!user) return { ok: false, error: "Author not found." };
  const name =
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email;
  return { ok: true, name };
}

async function validateCategoryIds(
  ids: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (ids.length === 0) return { ok: true };
  const count = await prisma.category.count({
    where: { id: { in: ids }, tenantId: TENANT_ID },
  });
  if (count !== ids.length) return { ok: false, error: "Some selected categories were not found." };
  return { ok: true };
}

export async function createArticle(formData: FormData): Promise<ActionResult> {
  await requireSection("articles");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const metaDesc = String(formData.get("metaDesc") ?? "").trim() || null;
  const featuredImageAssetId = String(formData.get("featuredImageAssetId") ?? "").trim() || null;
  const categoryIds = parseCategoryIds(formData);
  const categoryId = categoryIds[0] ?? null;
  const authorId = String(formData.get("authorId") ?? "").trim() || null;
  const tagNames = parseTagNames(formData);
  const slug = String(formData.get("slug") ?? "").trim()
    || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const seoTitle = String(formData.get("seoTitle") ?? "").trim() || null;
  const metaKeywords = String(formData.get("metaKeywords") ?? "[]").trim();
  const focusKeyphrase = String(formData.get("focusKeyphrase") ?? "").trim() || null;
  const ogImage = String(formData.get("ogImage") ?? "").trim() || null;
  const canonicalUrl = String(formData.get("canonicalUrl") ?? "").trim() || null;
  const robotsIndex = formData.get("robotsIndex") !== "false";
  const robotsFollow = formData.get("robotsFollow") !== "false";
  const jsonSchema = String(formData.get("jsonSchema") ?? "").trim() || null;

  if (!title) return { ok: false, error: "Title is required." };
  if (!body) return { ok: false, error: "Body is required." };

  try {
    if (featuredImageAssetId) {
      const asset = await prisma.asset.findFirst({
        where: { id: featuredImageAssetId, tenantId: TENANT_ID },
        select: { id: true },
      });
      if (!asset) return { ok: false, error: "Featured image asset not found." };
    }
    const categoriesCheck = await validateCategoryIds(categoryIds);
    if (!categoriesCheck.ok) return categoriesCheck;
    const authorCheck = await resolveAuthor(authorId);
    if (!authorCheck.ok) return authorCheck;

    const row = await prisma.contentTemplate.create({
      data: {
        tenantId: TENANT_ID,
        title,
        slug,
        body,
        metaDesc,
        featuredImageAssetId,
        categoryId: categoryId || undefined,
        authorId,
        author: authorCheck.name,
        status: "DRAFT",
        seoTitle,
        metaKeywords,
        focusKeyphrase,
        ogImage,
        canonicalUrl,
        robotsIndex,
        robotsFollow,
        jsonSchema,
        categories: {
          create: categoryIds.map((categoryIdValue) => ({ categoryId: categoryIdValue })),
        },
      },
    });
    for (const name of tagNames) {
      const tag = await prisma.articleTag.upsert({
        where: { tenantId_slug: { tenantId: TENANT_ID, slug: tagSlug(name) } },
        create: { tenantId: TENANT_ID, name, slug: tagSlug(name) },
        update: { name },
      });
      await prisma.contentTemplateTag.createMany({
        data: [{ templateId: row.id, tagId: tag.id }],
        skipDuplicates: true,
      });
    }
    const customFields = await saveCustomFieldValues(
      "article",
      row.id,
      String(formData.get("customFieldValues") ?? "{}"),
    );
    if (!customFields.ok) return customFields;
    await logAudit({
      action: "ARTICLE_CREATE",
      entity: "ContentTemplate",
      entityId: row.id,
      meta: { title },
    });
    revalidatePath("/admin/articles");
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create article." };
  }
}

export async function updateArticle(
  id: string,
  formData: FormData,
): Promise<ActionResult> {
  await requireSection("articles");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const metaDesc = String(formData.get("metaDesc") ?? "").trim() || null;
  const featuredImageAssetId = String(formData.get("featuredImageAssetId") ?? "").trim() || null;
  const categoryIds = parseCategoryIds(formData);
  const categoryId = categoryIds[0] ?? null;
  const authorId = String(formData.get("authorId") ?? "").trim() || null;
  const tagNames = parseTagNames(formData);
  const status = String(formData.get("status") ?? "DRAFT").trim();
  const slug = String(formData.get("slug") ?? "").trim()
    || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const seoTitle = String(formData.get("seoTitle") ?? "").trim() || null;
  const metaKeywords = String(formData.get("metaKeywords") ?? "[]").trim();
  const focusKeyphrase = String(formData.get("focusKeyphrase") ?? "").trim() || null;
  const ogImage = String(formData.get("ogImage") ?? "").trim() || null;
  const canonicalUrl = String(formData.get("canonicalUrl") ?? "").trim() || null;
  const robotsIndex = formData.get("robotsIndex") !== "false";
  const robotsFollow = formData.get("robotsFollow") !== "false";
  const jsonSchema = String(formData.get("jsonSchema") ?? "").trim() || null;

  if (!title) return { ok: false, error: "Title is required." };
  if (!body) return { ok: false, error: "Body is required." };

  try {
    if (featuredImageAssetId) {
      const asset = await prisma.asset.findFirst({
        where: { id: featuredImageAssetId, tenantId: TENANT_ID },
        select: { id: true },
      });
      if (!asset) return { ok: false, error: "Featured image asset not found." };
    }

    const categoriesCheck = await validateCategoryIds(categoryIds);
    if (!categoriesCheck.ok) return categoriesCheck;
    const authorCheck = await resolveAuthor(authorId);
    if (!authorCheck.ok) return authorCheck;

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.contentTemplate.updateMany({
        where: { id, tenantId: TENANT_ID },
        data: {
          title,
          slug,
          body,
          metaDesc,
          featuredImageAssetId,
          categoryId: categoryId || null,
          authorId,
          author: authorCheck.name,
          status: status as ContentStatus,
          seoTitle,
          metaKeywords,
          focusKeyphrase,
          ogImage,
          canonicalUrl,
          robotsIndex,
          robotsFollow,
          jsonSchema,
        },
      });
      if (updated.count === 0) return updated;

      await tx.contentTemplateCategory.deleteMany({ where: { templateId: id } });
      if (categoryIds.length > 0) {
        await tx.contentTemplateCategory.createMany({
          data: categoryIds.map((categoryIdValue) => ({ templateId: id, categoryId: categoryIdValue })),
          skipDuplicates: true,
        });
      }

      await tx.contentTemplateTag.deleteMany({ where: { templateId: id } });
      for (const name of tagNames) {
        const tag = await tx.articleTag.upsert({
          where: { tenantId_slug: { tenantId: TENANT_ID, slug: tagSlug(name) } },
          create: { tenantId: TENANT_ID, name, slug: tagSlug(name) },
          update: { name },
        });
        await tx.contentTemplateTag.createMany({
          data: [{ templateId: id, tagId: tag.id }],
          skipDuplicates: true,
        });
      }
      return updated;
    });
    if (result.count === 0) return { ok: false, error: "Article not found." };
    const customFields = await saveCustomFieldValues(
      "article",
      id,
      String(formData.get("customFieldValues") ?? "{}"),
    );
    if (!customFields.ok) return customFields;
    await logAudit({
      action: "ARTICLE_UPDATE",
      entity: "ContentTemplate",
      entityId: id,
      meta: { title, slug },
    });
    revalidatePath("/admin/articles");
    revalidatePath(`/admin/articles/${id}/edit`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update article." };
  }
}

export async function deleteArticle(id: string, _formData: FormData): Promise<void> {
  await requireSection("articles");
  try {
    const article = await prisma.contentTemplate.findFirst({
      where: { id, tenantId: TENANT_ID },
      select: { id: true },
    });
    if (!article) return;
    await prisma.contentVariant.deleteMany({ where: { templateId: id } });
    await prisma.contentTemplate.deleteMany({ where: { id, tenantId: TENANT_ID } });
    await logAudit({
      action: "ARTICLE_DELETE",
      entity: "ContentTemplate",
      entityId: id,
    });
    revalidatePath("/admin/articles");
  } catch {
    // silently ignore
  }
}

export async function createArticleForm(formData: FormData): Promise<void> {
  await createArticle(formData);
}

export async function deleteArticleForm(id: string, _formData: FormData): Promise<void> {
  await deleteArticle(id, _formData);
}
