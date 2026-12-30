-- Per-user session version embedded in the signed session cookie. Bumping the
-- value invalidates every previously issued session for that user.
ALTER TABLE "User" ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
