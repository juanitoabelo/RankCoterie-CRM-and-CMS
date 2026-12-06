-- Make Region Widgets global (tenant-scoped), not per-region.
-- Dedupe any tokenName collisions across regions by keeping the earliest row.
DELETE FROM "RegionWidget" a
USING "RegionWidget" b
WHERE a."tenantId" = b."tenantId"
  AND lower(a."tokenName") = lower(b."tokenName")
  AND (a."createdAt" > b."createdAt" OR (a."createdAt" = b."createdAt" AND a."id" > b."id"));

DROP INDEX IF EXISTS "RegionWidget_tenantId_regionId_position_idx";
DROP INDEX IF EXISTS "RegionWidget_regionId_tokenName_key";

ALTER TABLE "RegionWidget" DROP CONSTRAINT IF EXISTS "RegionWidget_regionId_fkey";
ALTER TABLE "RegionWidget" DROP COLUMN IF EXISTS "regionId";

CREATE UNIQUE INDEX "RegionWidget_tenantId_tokenName_key" ON "RegionWidget"("tenantId", "tokenName");
CREATE INDEX "RegionWidget_tenantId_position_idx" ON "RegionWidget"("tenantId", "position");
