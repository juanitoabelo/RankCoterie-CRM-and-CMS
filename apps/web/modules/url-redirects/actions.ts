"use server";

import { revalidatePath } from "next/cache";
import { prisma, TENANT_ID } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { requireSection } from "@/modules/auth";
import { invalidateUrlRedirectCache } from "./lookup";
import { isExternalDestination, normalizeSourcePath } from "./normalize";

export type RedirectActionResult = { ok: true } | { ok: false; error: string };

const ALLOWED_STATUS_CODES = new Set([301, 302, 307, 308]);
const MAX_PATH_LENGTH = 2048;
const MAX_NOTE_LENGTH = 300;

type RedirectData = {
  sourcePath: string;
  destination: string;
  statusCode: number;
  note: string | null;
  isActive: boolean;
};

function parseRedirect(
  formData: FormData,
): { data: RedirectData } | { error: string } {
  const rawSource = String(formData.get("sourcePath") ?? "").trim();
  const destination = String(formData.get("destination") ?? "").trim();
  const statusCode = Number(formData.get("statusCode") ?? 301);
  const note = String(formData.get("note") ?? "").trim();
  const isActive =
    formData.get("isActive") === "on" || formData.get("isActive") === "true";

  const sourcePath = normalizeSourcePath(rawSource);
  if (!sourcePath || sourcePath === "/") {
    return { error: "Source path is required (for example /old-slug/)." };
  }
  if (sourcePath.length > MAX_PATH_LENGTH) {
    return { error: `Source path must be ${MAX_PATH_LENGTH} characters or fewer.` };
  }
  if (!destination) {
    return { error: "Destination is required." };
  }
  if (destination.length > MAX_PATH_LENGTH) {
    return { error: `Destination must be ${MAX_PATH_LENGTH} characters or fewer.` };
  }
  if (!isExternalDestination(destination) && !destination.startsWith("/")) {
    return {
      error: "Destination must start with / (internal) or be a full http(s) URL.",
    };
  }
  if (!ALLOWED_STATUS_CODES.has(statusCode)) {
    return { error: "Status code must be one of 301, 302, 307, or 308." };
  }
  if (note.length > MAX_NOTE_LENGTH) {
    return { error: `Note must be ${MAX_NOTE_LENGTH} characters or fewer.` };
  }
  if (
    !isExternalDestination(destination) &&
    normalizeSourcePath(destination) === sourcePath
  ) {
    return { error: "Source and destination cannot be the same path." };
  }

  return {
    data: {
      sourcePath,
      destination,
      statusCode,
      note: note || null,
      isActive,
    },
  };
}

function refreshRedirectState(): void {
  invalidateUrlRedirectCache();
  revalidatePath("/admin/url-redirects");
}

export async function listUrlRedirects() {
  await requireSection("general");
  return prisma.urlRedirect.findMany({
    where: { tenantId: TENANT_ID },
    orderBy: [{ createdAt: "desc" }],
  });
}

export async function getUrlRedirect(id: string) {
  await requireSection("general");
  return prisma.urlRedirect.findFirst({
    where: { id, tenantId: TENANT_ID },
  });
}

export async function createUrlRedirect(
  formData: FormData,
): Promise<RedirectActionResult & { id?: string }> {
  const actor = await requireSection("general");
  const parsed = parseRedirect(formData);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  const existing = await prisma.urlRedirect.findFirst({
    where: { tenantId: TENANT_ID, sourcePath: parsed.data.sourcePath },
    select: { id: true },
  });
  if (existing) {
    return {
      ok: false,
      error: `A redirect for ${parsed.data.sourcePath} already exists.`,
    };
  }

  try {
    const row = await prisma.urlRedirect.create({
      data: { ...parsed.data, tenantId: TENANT_ID },
    });
    await logAudit({
      action: "URL_REDIRECT_CREATE",
      entity: "UrlRedirect",
      entityId: row.id,
      actorId: actor.id,
      meta: {
        sourcePath: row.sourcePath,
        destination: row.destination,
        statusCode: row.statusCode,
      },
    });
    refreshRedirectState();
    return { ok: true, id: row.id };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to create URL redirect.",
    };
  }
}

export async function updateUrlRedirect(
  formData: FormData,
): Promise<RedirectActionResult> {
  const actor = await requireSection("general");
  const id = String(formData.get("id") ?? "").trim();
  if (!id) return { ok: false, error: "Missing redirect id." };

  const parsed = parseRedirect(formData);
  if ("error" in parsed) return { ok: false, error: parsed.error };

  const conflict = await prisma.urlRedirect.findFirst({
    where: {
      tenantId: TENANT_ID,
      sourcePath: parsed.data.sourcePath,
      NOT: { id },
    },
    select: { id: true },
  });
  if (conflict) {
    return {
      ok: false,
      error: `A redirect for ${parsed.data.sourcePath} already exists.`,
    };
  }

  try {
    const result = await prisma.urlRedirect.updateMany({
      where: { id, tenantId: TENANT_ID },
      data: parsed.data,
    });
    if (result.count === 0) {
      return { ok: false, error: "URL redirect not found." };
    }
    await logAudit({
      action: "URL_REDIRECT_UPDATE",
      entity: "UrlRedirect",
      entityId: id,
      actorId: actor.id,
      meta: {
        sourcePath: parsed.data.sourcePath,
        destination: parsed.data.destination,
        statusCode: parsed.data.statusCode,
        isActive: parsed.data.isActive,
      },
    });
    refreshRedirectState();
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to update URL redirect.",
    };
  }
}

export async function deleteUrlRedirect(
  id: string,
): Promise<RedirectActionResult> {
  const actor = await requireSection("general");

  const row = await prisma.urlRedirect.findFirst({
    where: { id, tenantId: TENANT_ID },
    select: { sourcePath: true },
  });
  if (!row) return { ok: false, error: "URL redirect not found." };

  try {
    const result = await prisma.urlRedirect.deleteMany({
      where: { id, tenantId: TENANT_ID },
    });
    if (result.count === 0) {
      return { ok: false, error: "URL redirect not found." };
    }
    await logAudit({
      action: "URL_REDIRECT_DELETE",
      entity: "UrlRedirect",
      entityId: id,
      actorId: actor.id,
      meta: { sourcePath: row.sourcePath },
    });
    refreshRedirectState();
    return { ok: true };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Failed to delete URL redirect.",
    };
  }
}
