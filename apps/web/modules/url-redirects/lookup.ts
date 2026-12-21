/**
 * URL Redirect lookup used by the request proxy.
 *
 * Active redirects for the tenant are loaded once into an in-memory map and
 * refreshed on a short TTL, so the proxy never touches the database on a normal
 * request. Everything is best-effort: any failure resolves to "no redirect" so
 * a redirect lookup can never take a healthy page down.
 */

import { TENANT_ID } from "@/lib/tenant";
import { isExternalDestination, normalizeSourcePath } from "./normalize";

type Entry = { id: string; destination: string; statusCode: number };
type Cache = { map: Map<string, Entry>; loadedAt: number };

const CACHE_TTL_MS = 30_000;
const HIT_WRITE_INTERVAL_MS = 60_000;
// Best-effort bound so a slow/unreachable database can never stall the proxy
// (and the pages it guards) for more than this. On timeout we cache an empty
// map so subsequent requests don't each pay the wait.
const LOAD_TIMEOUT_MS = 2_000;

let cache: Cache | null = null;
const lastHitWrite = new Map<string, number>();

/** Drop the cached map (called after admin edits; TTL covers cross-process). */
export function invalidateUrlRedirectCache(): void {
  cache = null;
}

async function loadMap(): Promise<Map<string, Entry>> {
  const { prisma } = await import("@/modules/shared");
  const rows = await prisma.urlRedirect.findMany({
    where: { tenantId: TENANT_ID, isActive: true },
    select: { id: true, sourcePath: true, destination: true, statusCode: true },
  });

  const map = new Map<string, Entry>();
  for (const row of rows) {
    const key = normalizeSourcePath(row.sourcePath);
    if (key) {
      map.set(key, {
        id: row.id,
        destination: row.destination,
        statusCode: row.statusCode,
      });
    }
  }
  return map;
}

async function getMap(): Promise<Map<string, Entry>> {
  if (cache && Date.now() - cache.loadedAt <= CACHE_TTL_MS) {
    return cache.map;
  }
  let map: Map<string, Entry>;
  try {
    map = await Promise.race([
      loadMap(),
      new Promise<Map<string, Entry>>((_, reject) =>
        setTimeout(() => reject(new Error("url-redirect load timeout")), LOAD_TIMEOUT_MS),
      ),
    ]);
  } catch {
    map = new Map();
  }
  cache = { map, loadedAt: Date.now() };
  return cache.map;
}

export type ResolvedRedirect = {
  id: string;
  destination: string;
  statusCode: number;
};

/**
 * Resolve a request pathname to an active redirect, or `null`.
 * Admin paths are never redirected.
 */
export async function resolveUrlRedirect(
  pathname: string,
): Promise<ResolvedRedirect | null> {
  const key = normalizeSourcePath(pathname);
  if (!key || key === "/") return null;
  if (key === "/admin" || key.startsWith("/admin/")) return null;

  let map: Map<string, Entry>;
  try {
    map = await getMap();
  } catch {
    return null;
  }

  const entry = map.get(key);
  if (!entry) return null;

  // Loop guard: never redirect a path back to itself.
  if (
    !isExternalDestination(entry.destination) &&
    normalizeSourcePath(entry.destination) === key
  ) {
    return null;
  }

  recordHit(entry.id);
  return entry;
}

function recordHit(id: string): void {
  const now = Date.now();
  const last = lastHitWrite.get(id) ?? 0;
  if (now - last < HIT_WRITE_INTERVAL_MS) return;
  lastHitWrite.set(id, now);

  void import("@/modules/shared")
    .then(({ prisma }) =>
      prisma.urlRedirect.update({
        where: { id },
        data: { hitCount: { increment: 1 }, lastHitAt: new Date() },
      }),
    )
    .catch(() => {
      /* hit tracking is best-effort */
    });
}
