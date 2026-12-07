CREATE TABLE "UrlRedirect" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "sourcePath" VARCHAR(2048) NOT NULL,
    "destination" VARCHAR(2048) NOT NULL,
    "statusCode" INTEGER NOT NULL DEFAULT 301,
    "note" VARCHAR(300),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "hitCount" INTEGER NOT NULL DEFAULT 0,
    "lastHitAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UrlRedirect_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "UrlRedirect_tenantId_sourcePath_key" ON "UrlRedirect"("tenantId", "sourcePath");
CREATE INDEX "UrlRedirect_tenantId_isActive_idx" ON "UrlRedirect"("tenantId", "isActive");
