-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- Convert enum columns to text while preserving existing values
ALTER TABLE "Source" ALTER COLUMN "category" TYPE TEXT USING "category"::TEXT;

ALTER TABLE "Article" ALTER COLUMN "category" DROP DEFAULT;
ALTER TABLE "Article" ALTER COLUMN "category" TYPE TEXT USING "category"::TEXT;
ALTER TABLE "Article" ALTER COLUMN "category" SET DEFAULT 'GENERAL';

-- DropEnum
DROP TYPE "ArticleCategory";

-- CreateIndex
CREATE UNIQUE INDEX "Category_userId_slug_key" ON "Category"("userId", "slug");

-- CreateIndex
CREATE INDEX "Category_userId_idx" ON "Category"("userId");

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
