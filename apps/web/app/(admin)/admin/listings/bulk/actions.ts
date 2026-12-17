"use server";

import { revalidatePath } from "next/cache";
import type { ListingStatus, ListingTier } from "@prisma/client";
import { prisma } from "@/lib/directory/prismaCatalog";
import { logAudit } from "@/lib/audit";
import { TENANT_ID } from "@/lib/tenant";
import { requireSection } from "@/modules/auth";

export type ActionResult = { ok: true; count?: number } | { ok: false; error: string };

export async function bulkUpdateListings(formData: FormData): Promise<ActionResult> {
  await requireSection("listings");

  const action = formData.get("action") as string;
  const ids = formData.getAll("ids") as string[];
  const value = formData.get("value") as string;

  if (!ids.length) return { ok: false, error: "No listings selected" };

  try {
    const updateData: { status?: ListingStatus; tier?: ListingTier; featuredUntil?: Date | null } = {};

    switch (action) {
      case "status":
        if (!["DRAFT", "PENDING_REVIEW", "LIVE", "SUSPENDED", "EXPIRED"].includes(value)) {
          return { ok: false, error: "Invalid status" };
        }
        updateData.status = value as ListingStatus;
        break;
      case "tier":
        if (!["FREE", "STANDARD", "PREMIUM", "FEATURED", "SUPPRESSED"].includes(value)) {
          return { ok: false, error: "Invalid tier" };
        }
        updateData.tier = value as ListingTier;
        break;
      case "featured":
        if (value === "true") {
          updateData.featuredUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        } else {
          updateData.featuredUntil = null;
        }
        break;
      default:
        return { ok: false, error: "Invalid action" };
    }

    const result = await prisma.listing.updateMany({
      where: { id: { in: ids }, tenantId: TENANT_ID },
      data: updateData,
    });

    await logAudit({
      action: "LISTING_BULK_UPDATE",
      entity: "Listing",
      entityId: ids.join(","),
      meta: { action, value, count: result.count },
    });

    revalidatePath("/admin/listings");
    revalidatePath("/", "layout");

    return { ok: true, count: result.count };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Bulk update failed" };
  }
}

export async function bulkDeleteListings(formData: FormData): Promise<ActionResult> {
  await requireSection("listings");

  const ids = formData.getAll("ids") as string[];

  if (!ids.length) return { ok: false, error: "No listings selected" };

  try {
    const result = await prisma.listing.deleteMany({
      where: { id: { in: ids }, tenantId: TENANT_ID },
    });

    await logAudit({
      action: "LISTING_BULK_DELETE",
      entity: "Listing",
      entityId: ids.join(","),
      meta: { count: result.count },
    });

    revalidatePath("/admin/listings");
    revalidatePath("/", "layout");

    return { ok: true, count: result.count };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Bulk delete failed" };
  }
}

export async function exportListings(formData: FormData): Promise<ActionResult> {
  await requireSection("listings");

  const ids = formData.getAll("ids") as string[];

  try {
    const where = ids.length ? { id: { in: ids } } : { tenantId: TENANT_ID };

    const listings = await prisma.listing.findMany({
      where,
      include: {
        categories: { include: { category: true } },
        regions: true,
        subscription: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return { ok: true, count: listings.length };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Export failed" };
  }
}