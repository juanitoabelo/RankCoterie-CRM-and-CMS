-- AlterTable
ALTER TABLE "Category" ADD COLUMN "faq" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "Company" ADD COLUMN "brandVoice" JSONB NOT NULL DEFAULT '{}';
