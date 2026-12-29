"use server";

import { revalidatePath } from "next/cache";
import { ContentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { requireSection } from "@/modules/auth";
import { sanitizeHtml } from "@/lib/style-guide";
import { TENANT_ID } from "@/modules/shared";
import { saveCustomFieldValues } from "../custom-fields/actions";

export type ActionResult = { ok: true } | { ok: false; error: string };

const SUBTOPIC_SORTABLE = [
  "title",
  "slug",
  "status",
  "author",
  "updatedAt",
  "createdAt",
] as const;

export type SubTopicListFilter = {
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
  dir?: "asc" | "desc";
};

/** Paginated subtopic list — search/sort run in the database. */
export async function listSubTopics(filter: SubTopicListFilter = {}) {
  await requireSection("templates");
  const { q = "", page = 1, pageSize = 25, sort = "", dir = "asc" } = filter;

  const where: Record<string, unknown> = { tenantId: TENANT_ID };
  if (q) {
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { author: { contains: q, mode: "insensitive" } },
    ];
  }

  const field = (SUBTOPIC_SORTABLE as readonly string[]).includes(sort) ? sort : null;
  const orderBy: Prisma.ContentTemplateOrderByWithRelationInput[] = field
    ? ([{ [field]: dir }, { id: "asc" }] as Prisma.ContentTemplateOrderByWithRelationInput[])
    : [{ title: "asc" }, { id: "asc" }];

  // `body` is the heavy column and is never shown in the list.
  const [items, total] = await Promise.all([
    prisma.contentTemplate.findMany({
      where,
      orderBy,
      skip: (Math.max(1, page) - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        title: true,
        author: true,
        status: true,
        updatedAt: true,
        featuredImage: { select: { id: true } },
      },
    }),
    prisma.contentTemplate.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getSubTopic(id: string) {
  await requireSection("templates");
  return prisma.contentTemplate.findFirst({
    where: { id, tenantId: TENANT_ID },
    include: {
      category: { select: { id: true, title: true, slug: true } },
      featuredImage: { select: { id: true } },
      sectionLinks: {
        include: { section: { select: { id: true, title: true, slug: true, order: true } } },
        orderBy: { order: "asc" },
      },
    },
  });
}

export async function getTopicOptions() {
  await requireSection("templates");
  return prisma.category.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });
}

export async function getSectionOptions() {
  await requireSection("templates");
  return prisma.section.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: { title: "asc" },
    select: { id: true, title: true },
  });
}

export async function createSubTopic(formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("templates");
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  const author =
    String(formData.get("author") ?? "").trim() ||
    `${actor.firstName ?? ""} ${actor.lastName ?? ""}`.trim() ||
    null;
  const slug = String(formData.get("slug") ?? "").trim()
    || title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  if (!title) return { ok: false, error: "Title is required." };

  try {
    const existing = await prisma.contentTemplate.findFirst({ where: { tenantId: TENANT_ID, slug } });
    if (existing) return { ok: false, error: "A subtopic with that slug already exists." };

    const subtopic = await prisma.contentTemplate.create({
      data: {
        tenantId: TENANT_ID,
        title,
        slug,
        body: body ? sanitizeHtml(body) : "",
        categoryId: categoryId || undefined,
        author,
        displaySections: JSON.stringify({ hiddenSectionIds: [] }),
        status: "DRAFT",
      },
    });
    const customFields = await saveCustomFieldValues(
      "subtopic",
      subtopic.id,
      String(formData.get("customFieldValues") ?? "{}"),
    );
    if (!customFields.ok) return customFields;
    await logAudit({ action: "TEMPLATE_CREATE", entity: "ContentTemplate", entityId: slug, meta: { slug, title }, actorId: actor.id });
    revalidatePath("/admin/templates");
    revalidatePath(`/subtopic/${slug}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create subtopic." };
  }
}

export async function updateSubTopic(id: string, formData: FormData): Promise<ActionResult> {
  const actor = await requireSection("templates");
  const title = String(formData.get("title") ?? "").trim();
  const slug = String(formData.get("slug") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const categoryId = String(formData.get("categoryId") ?? "").trim() || null;
  const author = String(formData.get("author") ?? "").trim() || null;
  const featuredImageAssetId = String(formData.get("featuredImageAssetId") ?? "").trim() || null;
  const displaySectionsRaw = String(formData.get("displaySections") ?? "[]").trim();
  const statusRaw = String(formData.get("status") ?? "").trim();

  if (!title) return { ok: false, error: "Title is required." };
  if (!slug) return { ok: false, error: "Slug is required." };

  const status = (Object.values(ContentStatus) as string[]).includes(statusRaw)
    ? (statusRaw as ContentStatus)
    : undefined;

  let displaySections: Prisma.InputJsonValue;
  try {
    const parsed: unknown = JSON.parse(displaySectionsRaw);
    if (
      parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed) &&
      Array.isArray((parsed as { hiddenSectionIds?: unknown }).hiddenSectionIds)
    ) {
      const ids = ((parsed as { hiddenSectionIds: unknown[] }).hiddenSectionIds).filter(
        (item): item is string => typeof item === "string",
      );
      displaySections = { hiddenSectionIds: ids };
    } else if (Array.isArray(parsed)) {
      // Legacy boolean array kept as-is.
      displaySections = parsed as Prisma.InputJsonValue;
    } else {
      displaySections = { hiddenSectionIds: [] };
    }
  } catch {
    displaySections = { hiddenSectionIds: [] };
  }

  try {
    const clash = await prisma.contentTemplate.findFirst({
      where: { tenantId: TENANT_ID, slug, NOT: { id } },
    });
    if (clash) return { ok: false, error: "A subtopic with that slug already exists." };

    const before = await prisma.contentTemplate.findFirst({
      where: { id, tenantId: TENANT_ID },
      select: { slug: true },
    });

    await prisma.contentTemplate.update({
      where: { id },
      data: {
        title,
        slug,
        body: body ? sanitizeHtml(body) : "",
        categoryId: categoryId || null,
        author,
        featuredImageAssetId: featuredImageAssetId || null,
        displaySections: displaySections as Prisma.InputJsonValue,
        ...(status ? { status } : {}),
      },
    });
    const customFields = await saveCustomFieldValues(
      "subtopic",
      id,
      String(formData.get("customFieldValues") ?? "{}"),
    );
    if (!customFields.ok) return customFields;

    await logAudit({ action: "TEMPLATE_UPDATE", entity: "ContentTemplate", entityId: id, meta: { slug, title }, actorId: actor.id });
    revalidatePath("/admin/templates");
    revalidatePath(`/admin/templates/${id}/edit`);
    revalidatePath(`/subtopic/${slug}`);
    if (before && before.slug !== slug) revalidatePath(`/subtopic/${before.slug}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update subtopic." };
  }
}

export async function updateSubTopicSections(id: string, sectionIds: string[]): Promise<ActionResult> {
  const actor = await requireSection("templates");
  try {
    // Remove existing links
    await prisma.subTopicSection.deleteMany({ where: { templateId: id } });
    // Create new links
    if (sectionIds.length > 0) {
      await prisma.subTopicSection.createMany({
        data: sectionIds.map((sectionId, i) => ({
          templateId: id,
          sectionId,
          order: i,
        })),
      });
    }
    await logAudit({ action: "TEMPLATE_UPDATE", entity: "ContentTemplate", entityId: id, meta: { field: "sectionLinks" }, actorId: actor.id });
    revalidatePath(`/admin/templates/${id}/edit`);
    const row = await prisma.contentTemplate.findFirst({ where: { id }, select: { slug: true } });
    if (row?.slug) revalidatePath(`/subtopic/${row.slug}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to save sections." };
  }
}

export async function updateSubTopicHiddenSections(id: string, hiddenIds: string[]): Promise<ActionResult> {
  const actor = await requireSection("templates");
  try {
    const clean = hiddenIds.filter((item): item is string => typeof item === "string");
    await prisma.contentTemplate.update({
      where: { id },
      data: { displaySections: { hiddenSectionIds: clean } as Prisma.InputJsonValue },
    });
    await logAudit({
      action: "TEMPLATE_UPDATE",
      entity: "ContentTemplate",
      entityId: id,
      meta: { field: "displaySections" },
      actorId: actor.id,
    });
    revalidatePath(`/admin/templates/${id}/edit`);
    const row = await prisma.contentTemplate.findFirst({ where: { id }, select: { slug: true } });
    if (row?.slug) revalidatePath(`/subtopic/${row.slug}`);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to save section visibility." };
  }
}

export async function deleteSubTopic(id: string): Promise<void> {
  await requireSection("templates");
  try {
    await prisma.subTopicSection.deleteMany({ where: { templateId: id } });
    await prisma.contentVariant.deleteMany({ where: { templateId: id } });
    await prisma.contentTemplate.delete({ where: { id } });
    await logAudit({ action: "TEMPLATE_DELETE", entity: "ContentTemplate", entityId: id });
    revalidatePath("/admin/templates");
  } catch { /* silently ignore */ }
}
