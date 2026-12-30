/**
 * Shared login core for the staff, company-owner, and directory-owner portals.
 *
 * Each portal keeps its own route/action/page but shares rate limiting,
 * password verification, and session creation. Portals decide their own
 * redirect target and whether a given user may sign in (separation of
 * company owners from the staff admin).
 */
import { redirect } from "next/navigation";
import { prisma, TENANT_ID } from "@/modules/shared";
import { createSession } from "@/modules/auth";
import { hashPassword, passwordNeedsRehash, verifyPassword } from "@/lib/passwords";
import { rateLimitShared } from "@/lib/rate-limit-shared";
import { getClientIp } from "@/lib/client-ip";
import type { LoginErrorCode } from "@/lib/auth/login-messages";

const MAX_ATTEMPTS = 5;
const IP_MAX_ATTEMPTS = 30;
const WINDOW_MS = 15 * 60 * 1000;

// Burn the same scrypt cost for unknown accounts so timing does not reveal
// whether an email/username exists. Built lazily once per process.
let dummyHash: string | null = null;
function getDummyHash(): string {
  dummyHash ??= hashPassword("not-a-real-account-timing-pad");
  return dummyHash;
}

export type PortalUser = {
  id: string;
  email: string;
  active: boolean;
  passwordHash: string;
  roles: { role: string }[];
};

/**
 * Rate-limited credential check. Returns the user on success, or an error
 * message. Never throws — callers decide how to surface/redirect failures.
 */
export type AuthFailure = {
  ok: false;
  error: string;
  code: LoginErrorCode;
};

export async function authenticatePortalUser(
  identifierRaw: string,
  password: string,
): Promise<{ ok: true; user: PortalUser } | AuthFailure> {
  const identifier = identifierRaw.trim().toLowerCase();
  if (!identifier || !password) {
    return { ok: false, code: "required", error: "Email/username and password are required." };
  }

  // Per-IP throttle complements the per-identifier limiter below: it blunts
  // distributed guessing and stops one attacker from locking out many accounts.
  const ip = await getClientIp();
  if (ip) {
    const ipLimit = await rateLimitShared(`loginIp:${ip}`, IP_MAX_ATTEMPTS, WINDOW_MS);
    if (!ipLimit.ok) {
      return { ok: false, code: "rate", error: "Too many login attempts. Try again later." };
    }
  }

  const now = Date.now();
  const attempt = await prisma.loginAttempt.findUnique({ where: { email: identifier } });
  if (attempt && attempt.resetAt.getTime() > now && attempt.count >= MAX_ATTEMPTS) {
    return { ok: false, code: "rate", error: "Too many login attempts. Try again later." };
  }

  const user = await prisma.user.findFirst({
    where: {
      tenantId: TENANT_ID,
      OR: [
        { email: { equals: identifier, mode: "insensitive" } },
        { username: identifier },
      ],
    },
    include: { roles: true },
  });
  if (!user || !user.active) {
    // Equalize timing with a real password check.
    verifyPassword(getDummyHash(), password);
    await recordFailedAttempt(identifier, now);
    return { ok: false, code: "invalid", error: "Invalid email, username, or password." };
  }

  const ok = verifyPassword(user.passwordHash, password);
  if (!ok) {
    await recordFailedAttempt(identifier, now);
    return { ok: false, code: "invalid", error: "Invalid email, username, or password." };
  }

  // Upgrade legacy hashes with weaker scrypt params transparently on login.
  if (passwordNeedsRehash(user.passwordHash)) {
    await prisma.user
      .update({ where: { id: user.id }, data: { passwordHash: hashPassword(password) } })
      .catch(() => null);
  }

  await prisma.loginAttempt.deleteMany({ where: { email: identifier } });
  return { ok: true, user };
}

/** Create the session after a successful authenticatePortalUser call. */
export async function startPortalSession(userId: string): Promise<void> {
  await createSession(userId);
}

/** Record a failed login so the rate limiter sees it. */
async function recordFailedAttempt(email: string, now: number): Promise<void> {
  const existing = await prisma.loginAttempt.findUnique({ where: { email } });
  if (!existing || existing.resetAt.getTime() <= now) {
    await prisma.loginAttempt.upsert({
      where: { email },
      create: { email, count: 1, resetAt: new Date(now + WINDOW_MS) },
      update: { count: 1, resetAt: new Date(now + WINDOW_MS) },
    });
  } else {
    await prisma.loginAttempt.update({
      where: { email },
      data: { count: existing.count + 1 },
    });
  }
}

/** Redirect helper so portals keep a single place that decides landing pages. */
export function portalRedirect(path: string): never {
  redirect(path);
}
