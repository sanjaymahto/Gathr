-- AlterTable
ALTER TABLE "User" ADD COLUMN "username" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- Existing My Space articles become drafts so nothing is public until explicitly published
UPDATE "Article" SET "publishedAt" = NULL
WHERE 'my-space' = ANY("tags");
