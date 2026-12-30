import { rateLimitShared } from "@/lib/rate-limit-shared";
import { getClientIp as readClientIp } from "@/lib/client-ip";

/**
 * Best-effort client IP for abuse damping. Behind a proxy/CDN this reads the
 * trusted platform headers; in dev they're absent and we fall back to a
 * shared bucket.
 */
export async function getClientIp(): Promise<string> {
  return (await readClientIp()) ?? "unknown";
}

/**
 * Consume one hit from `scope` for the current client.
 * Returns null when allowed, or a user-facing error when throttled.
 */
export async function throttle(scope: string, limit: number, windowMs: number): Promise<string | null> {
  const ip = await getClientIp();
  const result = await rateLimitShared(`${scope}:${ip}`, limit, windowMs);
  if (result.ok) return null;
  return `Too many attempts — please wait ${result.retryAfterSeconds}s and try again.`;
}

/** Throttle helper for places that already know the identity (e.g. email). */
export async function throttleKey(scope: string, identity: string, limit: number, windowMs: number): Promise<string | null> {
  const result = await rateLimitShared(`${scope}:${identity.toLowerCase()}`, limit, windowMs);
  if (result.ok) return null;
  return `Too many attempts — please wait ${result.retryAfterSeconds}s and try again.`;
}
