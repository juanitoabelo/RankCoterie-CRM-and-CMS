-- CreateTable
CREATE TABLE "CategoryCityIntro" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "regionId" TEXT NOT NULL,
    "customText" TEXT NOT NULL,
    "faq" JSONB NOT NULL DEFAULT '[]',
    CONSTRAINT "CategoryCityIntro_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CategoryCityIntro_categoryId_regionId_key" ON "CategoryCityIntro"("categoryId", "regionId");

-- CreateIndex
CREATE INDEX "CategoryCityIntro_tenantId_categoryId_idx" ON "CategoryCityIntro"("tenantId", "categoryId");

-- AddForeignKey
ALTER TABLE "CategoryCityIntro" ADD CONSTRAINT "CategoryCityIntro_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CategoryCityIntro" ADD CONSTRAINT "CategoryCityIntro_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "Region"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
