-- CreateTable
CREATE TABLE "UserArticleRead" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "readProgress" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserArticleRead_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserArticleRead_userId_idx" ON "UserArticleRead"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "UserArticleRead_userId_articleId_key" ON "UserArticleRead"("userId", "articleId");

-- AddForeignKey
ALTER TABLE "UserArticleRead" ADD CONSTRAINT "UserArticleRead_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserArticleRead" ADD CONSTRAINT "UserArticleRead_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;
