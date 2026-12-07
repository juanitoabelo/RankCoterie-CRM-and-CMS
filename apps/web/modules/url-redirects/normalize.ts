/**
 * URL Redirect path normalization.
 *
 * Sources are stored in a canonical "extensionless, no trailing slash" form so a
 * migrated URL such as `/old-slug/`, `/old-slug.html`, and a full `https://…`
 * URL all match the same stored row. Destinations keep their authored form.
 */

/** True when a destination points off-site (http/https). */
export function isExternalDestination(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/**
 * Validate an authored destination: a safe internal absolute path, or a full
 * http(s) URL. Rejects protocol-relative (`//evil`), backslash (`/\evil`), and
 * control-character payloads that browsers can normalize into another origin.
 */
export function isSafeDestination(value: string): boolean {
  const v = String(value ?? "").trim();
  if (!v || v.length > 2048) return false;
  if (CONTROL_CHARS.test(v)) return false;

  if (/^https?:\/\//i.test(v)) {
    try {
      const url = new URL(v);
      return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0;
    } catch {
      return false;
    }
  }

  if (v.includes("\\")) return false;
  if (v.startsWith("//")) return false;
  return v.startsWith("/");
}

/**
 * Canonicalize a source path for storage and matching.
 * Returns `null` for empty input, otherwise a leading-slash path with no query,
 * hash, duplicate slashes, legacy file extension, or trailing slash.
 */
export function normalizeSourcePath(raw: string): string | null {
  let value = String(raw ?? "").trim();
  if (!value) return null;

  // Full URLs → their pathname.
  if (/^https?:\/\//i.test(value)) {
    try {
      value = new URL(value).pathname;
    } catch {
      return null;
    }
  }

  // Match on the path only — drop query string and hash.
  value = value.split("#")[0].split("?")[0];
  if (!value) return null;

  if (!value.startsWith("/")) value = `/${value}`;
  value = value.replace(/\/{2,}/g, "/");

  // Legacy index files and extensions resolve to the extensionless path.
  value = value.replace(/\/index\.(?:html?|php)$/i, "/");
  value = value.replace(/\.(?:html?|php)$/i, "");

  // Trim trailing slash(es) except for root.
  if (value.length > 1) value = value.replace(/\/+$/, "");

  return value || "/";
}
