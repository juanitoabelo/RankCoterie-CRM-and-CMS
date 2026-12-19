-- AlterTable
ALTER TABLE "ContentTemplate" ADD COLUMN "authorId" TEXT;

-- AddForeignKey
ALTER TABLE "ContentTemplate" ADD CONSTRAINT "ContentTemplate_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "ContentTemplateCategory" (
    "templateId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,

    CONSTRAINT "ContentTemplateCategory_pkey" PRIMARY KEY ("templateId","categoryId")
);

-- CreateTable
CREATE TABLE "ArticleTag" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArticleTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentTemplateTag" (
    "templateId" TEXT NOT NULL,
    "tagId" TEXT NOT NULL,

    CONSTRAINT "ContentTemplateTag_pkey" PRIMARY KEY ("templateId","tagId")
);

-- CreateIndex
CREATE INDEX "ContentTemplateCategory_categoryId_idx" ON "ContentTemplateCategory"("categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleTag_tenantId_slug_key" ON "ArticleTag"("tenantId", "slug");

-- CreateIndex
CREATE INDEX "ArticleTag_tenantId_name_idx" ON "ArticleTag"("tenantId", "name");

-- CreateIndex
CREATE INDEX "ContentTemplateTag_tagId_idx" ON "ContentTemplateTag"("tagId");

-- AddForeignKey
ALTER TABLE "ContentTemplateCategory" ADD CONSTRAINT "ContentTemplateCategory_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ContentTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentTemplateCategory" ADD CONSTRAINT "ContentTemplateCategory_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentTemplateTag" ADD CONSTRAINT "ContentTemplateTag_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "ContentTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentTemplateTag" ADD CONSTRAINT "ContentTemplateTag_tagId_fkey" FOREIGN KEY ("tagId") REFERENCES "ArticleTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill existing single category links into the join table.
INSERT INTO "ContentTemplateCategory" ("templateId", "categoryId")
SELECT "id", "categoryId" FROM "ContentTemplate" WHERE "categoryId" IS NOT NULL
ON CONFLICT DO NOTHING;
