CREATE TABLE "RegionWidget" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "regionId" TEXT NOT NULL,
    "title" VARCHAR(150) NOT NULL,
    "tokenName" VARCHAR(80) NOT NULL,
    "content" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RegionWidget_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "RegionWidget_regionId_tokenName_key" ON "RegionWidget"("regionId", "tokenName");
CREATE INDEX "RegionWidget_tenantId_regionId_position_idx" ON "RegionWidget"("tenantId", "regionId", "position");

ALTER TABLE "RegionWidget"
ADD CONSTRAINT "RegionWidget_regionId_fkey"
FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE CASCADE ON UPDATE CASCADE;