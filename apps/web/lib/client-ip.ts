/**
 * Best-effort client IP from proxy/platform headers.
 *
 * Prefer headers that the hosting proxy overwrites (Cloudflare
 * `cf-connecting-ip`, then `x-real-ip`). Fall back to the right-most
 * `x-forwarded-for` entry, which is appended by the nearest proxy, instead of
 * the left-most entry that a client can spoof. Only use these values for
 * rate-limiting, never for authorization.
 */
import { headers } from "next/headers";

type HeaderReader = { get(name: string): string | null };

export function clientIpFromHeaders(h: HeaderReader): string | null {
  const cf = h.get("cf-connecting-ip")?.trim();
  if (cf) return cf;

  const real = h.get("x-real-ip")?.trim();
  if (real) return real;

  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1] ?? null;
  }
  return null;
}

/** Client IP inside a server component/action. Null outside a request (tests). */
export async function getClientIp(): Promise<string | null> {
  try {
    const store = await headers();
    return clientIpFromHeaders(store);
  } catch {
    return null;
  }
}
