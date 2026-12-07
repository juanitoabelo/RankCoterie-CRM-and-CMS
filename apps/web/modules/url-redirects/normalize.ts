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
