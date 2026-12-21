/**
 * Durable rate limiter for production.
 *
 * The in-memory limiter in `rate-limit.ts` is fast but process-local, so on a
 * multi-instance host (Vercel) each instance keeps its own counters and a
 * caller can spread requests across instances to get extra attempts. This
 * module adds a shared counter backed by the existing database so limits hold
 * across instances, while keeping the in-memory hit as a cheap first layer.
 *
 * Uses the existing `LoginAttempt` table (arbitrary string key + counter +
 * resetAt) under a `rl:` key prefix so no schema change is required.
 */
import { prisma } from "@/modules/shared";
import { rateLimit, type RateLimitResult } from "./rate-limit";

const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
let lastCleanup = 0;

export async function rateLimitShared(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): Promise<RateLimitResult> {
  const local = rateLimit(key, limit, windowMs, now);
  if (!local.ok) return local;

  // Unit tests stay in-memory and never write to the database.
  if (process.env.VITEST || process.env.NODE_ENV === "test") return local;

  const storeKey = `rl:${key}`;
  try {
    if (now - lastCleanup > CLEANUP_INTERVAL_MS) {
      lastCleanup = now;
      await prisma.loginAttempt.deleteMany({
        where: { resetAt: { lt: new Date(now - 60_000) } },
      });
    }

    const existing = await prisma.loginAttempt.findUnique({
      where: { email: storeKey },
    });
    if (!existing || existing.resetAt.getTime() <= now) {
      await prisma.loginAttempt.upsert({
        where: { email: storeKey },
        create: { email: storeKey, count: 1, resetAt: new Date(now + windowMs) },
        update: { count: 1, resetAt: new Date(now + windowMs) },
      });
      return { ok: true, remaining: Math.max(limit - 1, 0) };
    }
    if (existing.count >= limit) {
      return {
        ok: false,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt.getTime() - now) / 1000)),
      };
    }
    await prisma.loginAttempt.update({
      where: { email: storeKey },
      data: { count: { increment: 1 } },
    });
    return { ok: true, remaining: Math.max(limit - existing.count - 1, 0) };
  } catch {
    // If the shared store is unavailable, the in-memory hit still counted.
    return local;
  }
}
