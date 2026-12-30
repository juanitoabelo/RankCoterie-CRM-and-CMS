/**
 * Auth Module — Session Management
 * 
 * Handles session creation, reading, and destruction using signed httpOnly cookies.
 */
import { cookies } from "next/headers";
import { prisma } from "@/lib/directory/prismaCatalog";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  encodeSessionPayload,
  signSessionToken,
  readSessionPayload,
  type SessionPayload,
} from "@/lib/session-token";

export { SESSION_COOKIE, SESSION_TTL_SECONDS };

/** Create a session for a user and set it as an httpOnly cookie. */
export async function createSession(uid: string): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: uid },
    select: { sessionVersion: true },
  });
  const payload = encodeSessionPayload({
    uid,
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    sv: user?.sessionVersion ?? 0,
  });
  const sig = await signSessionToken(payload);
  const value = `${payload}.${sig}`;
  (await cookies()).set(SESSION_COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

/** Read the current signed session payload from cookies. */
export async function getSessionPayload(): Promise<SessionPayload | null> {
  const store = await cookies();
  return readSessionPayload(store.get(SESSION_COOKIE)?.value);
}

/** Read the current signed session from cookies; returns uid or null. */
export async function getSessionUid(): Promise<string | null> {
  const payload = await getSessionPayload();
  return payload?.uid ?? null;
}

/** Destroy the session cookie and revoke every issued session for the user. */
export async function destroySession(): Promise<void> {
  const payload = await getSessionPayload().catch(() => null);
  if (payload?.uid) {
    await prisma.user
      .update({
        where: { id: payload.uid },
        data: { sessionVersion: { increment: 1 } },
      })
      .catch(() => null);
  }
  (await cookies()).delete(SESSION_COOKIE);
}
