/**
 * Rank Coterie — URL Redirect bulk-import parsing & validation (pure).
 *
 * Server actions feed this a cell matrix (from CSV or XLSX) plus the set of
 * source paths that already exist in the DB. No I/O here so it stays testable.
 */

import { isExternalDestination, normalizeSourcePath } from "@/modules/url-redirects/normalize";

export const MAX_URL_REDIRECT_IMPORT_ROWS = 1000;
const MAX_PATH_LENGTH = 2048;
const MAX_NOTE_LENGTH = 300;
const ALLOWED_STATUS_CODES = new Set([301, 302, 307, 308]);

export type UrlRedirectImportColumnKey =
  | "sourcePath"
  | "destination"
  | "statusCode"
  | "note"
  | "isActive";

export interface UrlRedirectImportColumn {
  key: UrlRedirectImportColumnKey;
  header: string;
  aliases?: string[];
  required?: boolean;
  note: string;
  format?: string;
}

export const URL_REDIRECT_IMPORT_COLUMNS: UrlRedirectImportColumn[] = [
  {
    key: "sourcePath",
    header: "Source Path",
    aliases: ["Source", "Old URL", "Old Url", "From", "Legacy URL", "Legacy Url"],
    required: true,
    note: "The old path that should redirect (for example /old-slug/). Full URLs are reduced to their path; .html/.php and trailing slashes are ignored when matching.",
    format: "/old-slug/",
  },
  {
    key: "destination",
    header: "Destination",
    aliases: ["Target", "New URL", "New Url", "To", "Destination URL", "Destination Url"],
    required: true,
    note: "Where to send the visitor — an internal path or a full external URL.",
    format: "/new-slug/ or https://…",
  },
  {
    key: "statusCode",
    header: "Status Code",
    aliases: ["Status", "Code", "Type", "Redirect Type", "Redirect Code"],
    note: "HTTP status. Blank defaults to 301 (permanent). Accepts Permanent/Temporary too.",
    format: "301 / 302 / 307 / 308",
  },
  {
    key: "note",
    header: "Note",
    aliases: ["Notes", "Comment", "Description"],
    note: "Optional admin note (max 300 chars).",
    format: "Text",
  },
  {
    key: "isActive",
    header: "Active",
    aliases: ["Enabled", "Status Active", "On"],
    note: "Whether the redirect is live. Blank defaults to Yes.",
    format: "Yes / No",
  },
];

const TRUE_VALUES = new Set(["true", "yes", "y", "1", "active", "enabled", "on"]);
const FALSE_VALUES = new Set(["false", "no", "n", "0", "inactive", "disabled", "off"]);

/** Normalize a header cell into a match key: "Old-URL" → "old url". */
function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseStatusCode(raw: string): { value: number } | { error: string } {
  const v = raw.trim().toLowerCase();
  if (!v) return { value: 301 };
  const alias: Record<string, number> = {
    "301": 301,
    "302": 302,
    "307": 307,
    "308": 308,
    permanent: 301,
    temporary: 302,
  };
  const value = alias[v];
  if (value === undefined || !ALLOWED_STATUS_CODES.has(value)) {
    return { error: `Status Code "${raw}" must be 301, 302, 307 or 308.` };
  }
  return { value };
}

function parseActive(raw: string): { value: boolean } | { error: string } {
  const v = raw.trim().toLowerCase();
  if (!v) return { value: true };
  if (TRUE_VALUES.has(v)) return { value: true };
  if (FALSE_VALUES.has(v)) return { value: false };
  return { error: `Active "${raw}" must be Yes/No (or true/false).` };
}

function buildHeaderMap(headerRow: string[]): {
  indexOf: Partial<Record<UrlRedirectImportColumnKey, number>>;
  ignored: string[];
} {
  const lookup = new Map<string, UrlRedirectImportColumnKey>();
  for (const col of URL_REDIRECT_IMPORT_COLUMNS) {
    lookup.set(normalizeHeader(col.header), col.key);
    for (const alias of col.aliases ?? []) lookup.set(normalizeHeader(alias), col.key);
  }
  const indexOf: Partial<Record<UrlRedirectImportColumnKey, number>> = {};
  const ignored: string[] = [];
  headerRow.forEach((raw, i) => {
    const header = normalizeHeader(raw);
    if (!header) return;
    const key = lookup.get(header);
    if (key && indexOf[key] === undefined) indexOf[key] = i;
    else if (!key) ignored.push(raw.trim());
  });
  return { indexOf, ignored };
}

function cellAt(row: string[], index: number | undefined): string {
  if (index === undefined) return "";
  return (row[index] ?? "").trim();
}

export type UrlRedirectImportAction = "create" | "update" | "skip";

export interface UrlRedirectImportRow {
  /** Sheet row number (header = row 1, first data row = 2). */
  row: number;
  sourcePath: string;
  destination: string;
  action: UrlRedirectImportAction;
  errors: string[];
  values: {
    statusCode: number;
    note: string | null;
    isActive: boolean;
    /** Whether the cell was filled (so updates can leave blanks unchanged). */
    statusProvided: boolean;
    noteProvided: boolean;
    activeProvided: boolean;
  };
}

export type UrlRedirectImportParseResult =
  | { ok: true; rows: UrlRedirectImportRow[]; ignoredColumns: string[] }
  | { ok: false; error: string };

export interface UrlRedirectImportOptions {
  /** When true an existing source becomes an "update"; otherwise "skip". */
  updateExisting: boolean;
  /** Normalized source paths already present for this tenant. */
  existingSources: Set<string>;
}

/**
 * Parse a cell matrix (row 0 = header) into validated redirect rows.
 * Blank rows are dropped; row numbers keep their original sheet positions.
 */
export function parseUrlRedirectImport(
  matrix: string[][],
  opts: UrlRedirectImportOptions,
): UrlRedirectImportParseResult {
  if (!matrix.length) return { ok: false, error: "The file is empty." };

  const { indexOf, ignored } = buildHeaderMap(matrix[0]);
  if (indexOf.sourcePath === undefined || indexOf.destination === undefined) {
    return {
      ok: false,
      error:
        'Could not find "Source Path" and "Destination" columns in the header row. Download the CSV template to see the expected columns.',
    };
  }

  const data = matrix
    .map((cells, i) => ({ cells, sheetRow: i + 1 }))
    .filter(({ cells }) => cells.some((c) => c.trim() !== ""))
    .filter(({ sheetRow }) => sheetRow > 1);

  if (!data.length) return { ok: false, error: "No data rows found below the header row." };
  if (data.length > MAX_URL_REDIRECT_IMPORT_ROWS) {
    return {
      ok: false,
      error: `Too many rows (${data.length.toLocaleString()}). The limit is ${MAX_URL_REDIRECT_IMPORT_ROWS.toLocaleString()} rows per import — please split the file.`,
    };
  }

  const seenSources = new Map<string, number>();
  const rows: UrlRedirectImportRow[] = [];

  for (const { cells, sheetRow } of data) {
    const rawSource = cellAt(cells, indexOf.sourcePath);
    const destination = cellAt(cells, indexOf.destination);
    const rawStatus = cellAt(cells, indexOf.statusCode);
    const rawActive = cellAt(cells, indexOf.isActive);
    const note = cellAt(cells, indexOf.note);
    const status = parseStatusCode(rawStatus);
    const active = parseActive(rawActive);

    const errors: string[] = [];
    const sourcePath = normalizeSourcePath(rawSource);

    if (!sourcePath || sourcePath === "/") {
      errors.push("Source Path is required (for example /old-slug/).");
    } else if (sourcePath.length > MAX_PATH_LENGTH) {
      errors.push(`Source Path must be ${MAX_PATH_LENGTH} characters or fewer.`);
    }

    if (!destination) {
      errors.push("Destination is required.");
    } else if (destination.length > MAX_PATH_LENGTH) {
      errors.push(`Destination must be ${MAX_PATH_LENGTH} characters or fewer.`);
    } else if (!isExternalDestination(destination) && !destination.startsWith("/")) {
      errors.push("Destination must start with / (internal) or be a full http(s) URL.");
    } else if (
      sourcePath &&
      !isExternalDestination(destination) &&
      normalizeSourcePath(destination) === sourcePath
    ) {
      errors.push("Source and destination cannot be the same path.");
    }

    if ("error" in status) errors.push(status.error);
    if ("error" in active) errors.push(active.error);

    if (note.length > MAX_NOTE_LENGTH) {
      errors.push(`Note must be ${MAX_NOTE_LENGTH} characters or fewer.`);
    }

    if (sourcePath && sourcePath !== "/") {
      const prev = seenSources.get(sourcePath);
      if (prev !== undefined) {
        errors.push(`Duplicate source "${sourcePath}" (also on row ${prev}).`);
      } else {
        seenSources.set(sourcePath, sheetRow);
      }
    }

    let action: UrlRedirectImportAction = "create";
    if (sourcePath && opts.existingSources.has(sourcePath)) {
      action = opts.updateExisting ? "update" : "skip";
    }

    rows.push({
      row: sheetRow,
      sourcePath: sourcePath ?? "",
      destination,
      action,
      errors,
      values: {
        statusCode: "error" in status ? 301 : status.value,
        note: note || null,
        isActive: "error" in active ? true : active.value,
        statusProvided: rawStatus !== "",
        noteProvided: note !== "",
        activeProvided: rawActive !== "",
      },
    });
  }

  return { ok: true, rows, ignoredColumns: ignored };
}

/** Summary chips for the preview UI. */
export function summarizeUrlRedirectImport(rows: UrlRedirectImportRow[]): {
  total: number;
  create: number;
  update: number;
  skip: number;
  error: number;
} {
  const summary = { total: rows.length, create: 0, update: 0, skip: 0, error: 0 };
  for (const r of rows) {
    if (r.errors.length) summary.error++;
    else summary[r.action]++;
  }
  return summary;
}
