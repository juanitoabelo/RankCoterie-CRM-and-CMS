"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { prisma, TENANT_ID } from "@/modules/shared";
import { logAudit } from "@/lib/audit";
import { requireSection } from "@/modules/auth";
import { parseCsv } from "@/lib/admin/csv";
import { xlsxToMatrix } from "@/lib/admin/xlsx";
import {
  parseUrlRedirectImport,
  summarizeUrlRedirectImport,
  type UrlRedirectImportRow,
} from "@/lib/admin/url-redirect-import";
import { invalidateUrlRedirectCache } from "@/modules/url-redirects/lookup";

/** Comfort limit per file; the server-action body cap is 2 MB (next.config). */
const MAX_FILE_BYTES = 1.5 * 1024 * 1024;
const CREATE_CHUNK = 200;

export type ImportSummary = {
  total: number;
  create: number;
  update: number;
  skip: number;
  error: number;
};

export type PreviewRow = {
  row: number;
  sourcePath: string;
  destination: string;
  action: "create" | "update" | "skip";
  errors: string[];
};

export type UrlRedirectImportPreviewResult =
  | {
      ok: true;
      fileName: string;
      rows: PreviewRow[];
      summary: ImportSummary;
      ignoredColumns: string[];
    }
  | { ok: false; error: string };

export type ImportFailure = { row: number; sourcePath: string; error: string };

export type UrlRedirectImportCommitResult =
  | {
      ok: true;
      fileName: string;
      created: number;
      updated: number;
      skipped: number;
      failed: ImportFailure[];
      ignoredColumns: string[];
    }
  | { ok: false; error: string };

type Prepared =
  | {
      ok: true;
      fileName: string;
      rows: UrlRedirectImportRow[];
      ignoredColumns: string[];
      updateExisting: boolean;
    }
  | { ok: false; error: string };

function errMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Unexpected database error.";
}

async function prepareImport(formData: FormData): Promise<Prepared> {
  await requireSection("general");

  const updateExisting = formData.get("updateExisting") !== "false";

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: "Choose a CSV or Excel (.xlsx) file to upload." };
  }
  const fileName = file.name || "import";
  const dot = fileName.lastIndexOf(".");
  const ext = dot >= 0 ? fileName.slice(dot).toLowerCase() : "";
  if (ext !== ".csv" && ext !== ".xlsx") {
    return { ok: false, error: "Unsupported file type — upload a .csv or .xlsx file." };
  }
  if (file.size > MAX_FILE_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `File is ${mb} MB — the limit is 1.5 MB. Split the file and import in batches.`,
    };
  }

  let matrix: string[][];
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    matrix = ext === ".csv" ? parseCsv(buffer.toString("utf8")) : await xlsxToMatrix(buffer);
  } catch (e) {
    return { ok: false, error: `Could not read the file: ${errMessage(e)}` };
  }
  if (!matrix.length) return { ok: false, error: "The file is empty." };

  const first = parseUrlRedirectImport(matrix, {
    updateExisting,
    existingSources: new Set(),
  });
  if (!first.ok) return { ok: false, error: first.error };

  const sources = [...new Set(first.rows.map((r) => r.sourcePath).filter(Boolean))];
  const existing = sources.length
    ? await prisma.urlRedirect.findMany({
        where: { tenantId: TENANT_ID, sourcePath: { in: sources } },
        select: { sourcePath: true },
      })
    : [];

  const second = parseUrlRedirectImport(matrix, {
    updateExisting,
    existingSources: new Set(existing.map((r) => r.sourcePath)),
  });
  if (!second.ok) return { ok: false, error: second.error };

  return {
    ok: true,
    fileName,
    rows: second.rows,
    ignoredColumns: second.ignoredColumns,
    updateExisting,
  };
}

/** Parse + validate a spreadsheet without writing anything. */
export async function previewUrlRedirectImport(
  formData: FormData,
): Promise<UrlRedirectImportPreviewResult> {
  const prepared = await prepareImport(formData);
  if (!prepared.ok) return prepared;

  const rows: PreviewRow[] = prepared.rows.map((r) => ({
    row: r.row,
    sourcePath: r.sourcePath,
    destination:
      r.destination.length > 120 ? `${r.destination.slice(0, 120)}…` : r.destination,
    action: r.action,
    errors: r.errors,
  }));

  return {
    ok: true,
    fileName: prepared.fileName,
    rows,
    summary: summarizeUrlRedirectImport(prepared.rows),
    ignoredColumns: prepared.ignoredColumns,
  };
}

function createData(r: UrlRedirectImportRow): Prisma.UrlRedirectCreateManyInput {
  return {
    tenantId: TENANT_ID,
    sourcePath: r.sourcePath,
    destination: r.destination,
    statusCode: r.values.statusCode,
    note: r.values.note,
    isActive: r.values.isActive,
  };
}

function updateData(r: UrlRedirectImportRow): Prisma.UrlRedirectUpdateManyMutationInput {
  const data: Prisma.UrlRedirectUpdateManyMutationInput = {
    destination: r.destination,
  };
  if (r.values.statusProvided) data.statusCode = r.values.statusCode;
  if (r.values.noteProvided) data.note = r.values.note;
  if (r.values.activeProvided) data.isActive = r.values.isActive;
  return data;
}

/** Create/update the validated rows. Rows with errors are skipped and reported. */
export async function importUrlRedirectImport(
  formData: FormData,
): Promise<UrlRedirectImportCommitResult> {
  const actor = await requireSection("general");
  const prepared = await prepareImport(formData);
  if (!prepared.ok) return prepared;

  const { fileName, rows, ignoredColumns } = prepared;

  const validCreates = rows.filter((r) => !r.errors.length && r.action === "create");
  const validUpdates = rows.filter((r) => !r.errors.length && r.action === "update");
  const skipped = rows.filter((r) => !r.errors.length && r.action === "skip").length;
  const failed: ImportFailure[] = rows
    .filter((r) => r.errors.length)
    .map((r) => ({
      row: r.row,
      sourcePath: r.sourcePath || "—",
      error: r.errors.join(" "),
    }));

  if (!validCreates.length && !validUpdates.length) {
    if (failed.length) {
      return {
        ok: false,
        error: `Nothing to import — all rows are invalid (${failed.length} with errors).`,
      };
    }
    return {
      ok: false,
      error:
        skipped > 0
          ? `Nothing to import — all ${skipped} row(s) already exist. Enable "Update existing" to overwrite them.`
          : "Nothing to import.",
    };
  }

  let created = 0;
  let updated = 0;

  for (let i = 0; i < validCreates.length; i += CREATE_CHUNK) {
    const chunk = validCreates.slice(i, i + CREATE_CHUNK);
    try {
      await prisma.urlRedirect.createMany({ data: chunk.map(createData) });
      created += chunk.length;
    } catch {
      // Isolate a poisoned row (e.g. a source that raced in) instead of losing the batch.
      for (const row of chunk) {
        try {
          await prisma.urlRedirect.create({ data: createData(row) });
          created++;
        } catch (e) {
          failed.push({ row: row.row, sourcePath: row.sourcePath, error: errMessage(e) });
        }
      }
    }
  }

  for (const row of validUpdates) {
    try {
      const result = await prisma.urlRedirect.updateMany({
        where: { tenantId: TENANT_ID, sourcePath: row.sourcePath },
        data: updateData(row),
      });
      if (result.count === 0) {
        failed.push({
          row: row.row,
          sourcePath: row.sourcePath,
          error: "Redirect not found — it may have been deleted. Re-run the import.",
        });
      } else {
        updated += result.count;
      }
    } catch (e) {
      failed.push({ row: row.row, sourcePath: row.sourcePath, error: errMessage(e) });
    }
  }

  await logAudit({
    action: "URL_REDIRECT_BULK_IMPORT",
    entity: "UrlRedirect",
    entityId: fileName,
    meta: { created, updated, skipped, failed: failed.length, updateExisting: prepared.updateExisting },
    actorId: actor.id,
  });

  invalidateUrlRedirectCache();
  revalidatePath("/admin/url-redirects");

  return { ok: true, fileName, created, updated, skipped, failed, ignoredColumns };
}
