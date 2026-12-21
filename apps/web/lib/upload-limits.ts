/**
 * Upload size limits shared by the upload route and client-side pickers.
 *
 * Vercel Functions reject request bodies larger than ~4.5 MB before the route
 * runs, so the app cap is set below that limit. Files over the cap are stopped
 * in the browser with a clear message instead of hitting a platform 413.
 */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "4 MB";

export function uploadSizeError(bytes: number): string | null {
  return bytes > MAX_UPLOAD_BYTES ? `File too large (max ${MAX_UPLOAD_LABEL}).` : null;
}
