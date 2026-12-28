/**
 * Rank Coterie — proxy: URL redirects, legacy /g/ normalization, admin guard.
 *
 * 0. Admin-defined URL redirects (Admin → System Tools → URL Redirects) are
 *    matched first so migrated/retired slugs never 404. Active redirects are
 *    cached in-memory with a short TTL (see modules/url-redirects/lookup).
 * 1. Legacy /g/ URLs (.html/.php, index.php, missing trailing slash) → 301 to the
 *    canonical Next.js form. Region slugs are legacy DomainKeys — mixed case IS
 *    canonical (e.g. "San-Diego-California-CA"), so paths are NOT lowercased here.
 *    Name-based legacy variants need a mapping table from production exports —
 *    verify during Phase 3 traffic cutover.
 * 2. /admin/* requires a valid signed session (lib/session-token) — a user must be
 *    logged in. Fine-grained role gating happens per page/action server-side.
 */
import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, readSessionValue } from "@/lib/session-token";
import { resolveUrlRedirect } from "@/modules/url-redirects/lookup";
import { isSafeDestination } from "@/modules/url-redirects/normalize";

const G_PREFIX = "/g/";
const LEGACY_INDEX = /^\/g\/(index\.(html?|php))\/?$/i;
const LEGACY_EXT = /\.(html?|php)$/i;
const ADMIN_PREFIX = "/admin";
const ADMIN_ROUTE = /^\/admin(?:\/|$)/;

// Public storefront pages are the same for every visitor, so the CDN may cache
// the HTML. Vercel reads `CDN-Cache-Control` (it wins over the `private`
// Cache-Control that dynamic pages send) and Cloudflare reads
// `Cloudflare-CDN-Cache-Control`. Browsers always revalidate. Logged-in users
// and transactional pages stay private.
const STOREFRONT_CDN_CACHE = "public, s-maxage=60, stale-while-revalidate=300";
const STOREFRONT_CDN_HEADERS = ["CDN-Cache-Control", "Cloudflare-CDN-Cache-Control"] as const;
const UNCACHEABLE_PATHS = [
  /^\/apply(?:\/|$)/,
  /^\/cart(?:\/|$)/,
  /^\/checkout(?:\/|$)/,
  /^\/claim(?:\/|$)/,
  /^\/company(?:\/login)?(?:\/|$)/,
  /^\/listing\/login(?:\/|$)/,
  /^\/orders(?:\/|$)/,
  /^\/pay(?:\/|$)/,
  /^\/search(?:\/|$)/,
  /^\/upgrade(?:\/|$)/,
  /^\/wishlist(?:\/|$)/,
];

function storefrontCacheHeaders(pathname: string, req: NextRequest): Record<string, string> | null {
  if (req.method !== "GET" && req.method !== "HEAD") return null;
  if (ADMIN_ROUTE.test(pathname)) return null;
  if (pathname === "/api" || pathname.startsWith("/api/")) return null;
  if (UNCACHEABLE_PATHS.some((pattern) => pattern.test(pathname))) return null;

  // Never share HTML for a signed-in admin or company user, or for previews.
  const hasSession = req.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name === SESSION_COOKIE ||
        cookie.name.startsWith("canopy_") ||
        cookie.name === "__prerender_bypass" ||
        cookie.name === "__next_preview_data",
    );
  if (hasSession) {
    return { "Cache-Control": "private, no-store" };
  }

  const headers: Record<string, string> = {
    "Cache-Control": "public, max-age=0, must-revalidate",
  };
  for (const name of STOREFRONT_CDN_HEADERS) {
    headers[name] = STOREFRONT_CDN_CACHE;
  }
  return headers;
}

function legacyGRedirect(pathname: string, req: NextRequest): NextResponse | null {
  if (!pathname.startsWith(G_PREFIX)) return null;

  // Legacy index files → directory root.
  if (LEGACY_INDEX.test(pathname)) {
    return NextResponse.redirect(new URL(G_PREFIX, req.url), 301);
  }

  let target = pathname;

  // Strip .html / .htm / .php suffix.
  if (LEGACY_EXT.test(target)) {
    target = target.replace(LEGACY_EXT, "");
  }

  // Collapse duplicate slashes.
  target = target.replace(/\/{2,}/g, "/");

  // Enforce trailing slash (category AND region URLs are directory-style).
  if (target.length > 1 && !target.endsWith("/")) {
    target += "/";
  }

  if (target !== pathname) {
    const url = req.nextUrl.clone();
    url.pathname = target;
    url.search = "";
    return NextResponse.redirect(url, 301);
  }

  return null;
}

function withTrailingSlash(path: string): string {
  if (path === "/" || path.endsWith("/")) return path;
  const lastSegment = path.slice(path.lastIndexOf("/") + 1);
  // Leave file-like destinations (contain a dot) untouched.
  if (/\.[a-z0-9]+$/i.test(lastSegment)) return path;
  return `${path}/`;
}

async function urlRedirect(req: NextRequest): Promise<NextResponse | null> {
  const { pathname, search } = req.nextUrl;
  const resolved = await resolveUrlRedirect(pathname);
  if (!resolved) return null;
  // Defense in depth: never honour a stored destination that isn't a safe
  // internal path or a full http(s) URL (guards against legacy/tampered rows).
  if (!isSafeDestination(resolved.destination)) return null;

  if (/^https?:\/\//i.test(resolved.destination)) {
    return NextResponse.redirect(resolved.destination, resolved.statusCode);
  }

  const [rawPath, query] = resolved.destination.split("?");
  const url = req.nextUrl.clone();
  url.pathname = withTrailingSlash(rawPath || "/");
  url.search = query !== undefined ? `?${query}` : search;
  return NextResponse.redirect(url, resolved.statusCode);
}

async function adminGuard(req: NextRequest): Promise<NextResponse | null> {
  const { pathname } = req.nextUrl;
  if (!ADMIN_ROUTE.test(pathname)) return null;

  // Login page itself must stay reachable.
  if (pathname === `${ADMIN_PREFIX}/login` || pathname === `${ADMIN_PREFIX}/login/`) {
    return null;
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const uid = await readSessionValue(token);
  if (uid) return null;

  const url = req.nextUrl.clone();
  url.pathname = `${ADMIN_PREFIX}/login`;
  url.search = "";
  return NextResponse.redirect(url, 302);
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Admin-defined redirects take priority (migrated/retired URLs).
  const redirect = await urlRedirect(req);
  if (redirect) return redirect;

  const gRedirect = legacyGRedirect(pathname, req);
  if (gRedirect) return gRedirect;

  const guard = await adminGuard(req);
  if (guard) return guard;

  // Expose the canonical pathname to server components (used by the site
  // layout for page layouts and the admin layout for permission checks).
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-pathname", pathname);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  const cacheHeaders = storefrontCacheHeaders(pathname, req);
  if (cacheHeaders) {
    for (const [name, value] of Object.entries(cacheHeaders)) {
      response.headers.set(name, value);
    }
  }
  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\..*).*)"],
};