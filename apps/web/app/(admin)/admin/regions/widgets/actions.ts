"use server";

import { revalidatePath } from "next/cache";
import { prisma, TENANT_ID } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { sanitizeRegionContent } from "@/lib/region-content-sanitizer.server";
import { RESERVED_REGION_WIDGET_TOKENS } from "@/lib/directory/contentTokens";
import { revalidateAllGeoPages } from "@/lib/seo/geoRevalidation";
import { requireSection } from "@/modules/auth";

export type ActionResult = { ok: true } | { ok: false; error: string };

function normalizeTokenName(raw: string) {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

function parseWidget(formData: FormData): { data: { title: string; tokenName: string; content: string } } | { error: string } {
  const title = String(formData.get("title") ?? "").trim();
  const tokenName = normalizeTokenName(String(formData.get("tokenName") ?? ""));
  const content = String(formData.get("content") ?? "");

  if (!title || title.length > 150) {
    return { error: "Title is required and must be 150 characters or fewer." };
  }
  if (!/^[a-z0-9_-]+(?: [a-z0-9_-]+)*$/.test(tokenName) || tokenName.length > 80) {
    return { error: "Token name may contain letters, numbers, spaces, hyphens, and underscores." };
  }
  if (RESERVED_REGION_WIDGET_TOKENS.has(tokenName)) {
    return { error: `{{ ${tokenName} }} is a built-in token name and cannot be used.` };
  }
  if (content.length > 100_000) {
    return { error: "Content must be 100,000 characters or fewer." };
  }
  return { data: { title, tokenName, content: sanitizeRegionContent(content) } };
}

function revalidateWidgetPaths(id?: string) {
  revalidatePath("/admin/regions/widgets");
  if (id) revalidatePath(`/admin/regions/widgets/${id}`);
  if (id) revalidatePath(`/admin/regions/widgets/${id}/edit`);
  // Widgets resolve on both the GeoCategory parent pages and the region pages.
  revalidateAllGeoPages();
}

export async function listRegionWidgets() {
  await requireSection("regions");
  return prisma.regionWidget.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
  });
}

export async function getGlobalRegionWidgets() {
  await requireSection("regions");
  return listRegionWidgets();
}

export async function getRegionWidget(id: string) {
  await requireSection("regions");
  return prisma.regionWidget.findFirst({ where: { id, tenantId: TENANT_ID } });
}

export async function createRegionWidget(formData: FormData): Promise<ActionResult & { id?: string }> {
  await requireSection("regions");
  const parsed = parseWidget(formData);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  const existing = await prisma.regionWidget.findFirst({
    where: { tenantId: TENANT_ID, tokenName: parsed.data.tokenName },
    select: { id: true },
  });
  if (existing) return { ok: false, error: `The token {{ ${parsed.data.tokenName} }} is already used by another widget.` };

  try {
    const last = await prisma.regionWidget.findFirst({
      where: { tenantId: TENANT_ID },
      orderBy: { position: "desc" },
      select: { position: true },
    });
    const row = await prisma.regionWidget.create({
      data: { ...parsed.data, tenantId: TENANT_ID, position: (last?.position ?? -1) + 1 },
    });
    await logAudit({ action: "REGION_WIDGET_CREATE", entity: "RegionWidget", entityId: row.id, meta: { tokenName: row.tokenName } });
    revalidateWidgetPaths(row.id);
    return { ok: true, id: row.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to create Region Widget." };
  }
}

export async function updateRegionWidget(id: string, formData: FormData): Promise<ActionResult> {
  await requireSection("regions");
  const parsed = parseWidget(formData);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  const existing = await prisma.regionWidget.findFirst({
    where: { tenantId: TENANT_ID, tokenName: parsed.data.tokenName, NOT: { id } },
    select: { id: true },
  });
  if (existing) return { ok: false, error: `The token {{ ${parsed.data.tokenName} }} is already used by another widget.` };

  try {
    const result = await prisma.regionWidget.updateMany({
      where: { id, tenantId: TENANT_ID },
      data: parsed.data,
    });
    if (result.count === 0) return { ok: false, error: "Region Widget not found." };
    await logAudit({ action: "REGION_WIDGET_UPDATE", entity: "RegionWidget", entityId: id, meta: { tokenName: parsed.data.tokenName } });
    revalidateWidgetPaths(id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to update Region Widget." };
  }
}

export async function deleteRegionWidget(id: string): Promise<ActionResult> {
  await requireSection("regions");
  try {
    const row = await prisma.regionWidget.findFirst({ where: { id, tenantId: TENANT_ID }, select: { tokenName: true } });
    if (!row) return { ok: false, error: "Region Widget not found." };
    await prisma.regionWidget.delete({ where: { id } });
    await logAudit({ action: "REGION_WIDGET_DELETE", entity: "RegionWidget", entityId: id, meta: { tokenName: row?.tokenName } });
    revalidateWidgetPaths(id);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Failed to delete Region Widget." };
  }
}
