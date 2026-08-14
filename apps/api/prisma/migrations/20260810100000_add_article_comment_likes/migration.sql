-- CreateTable
CREATE TABLE "ArticleCommentLike" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "commentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArticleCommentLike_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ArticleCommentLike_commentId_idx" ON "ArticleCommentLike"("commentId");

-- CreateIndex
CREATE UNIQUE INDEX "ArticleCommentLike_userId_commentId_key" ON "ArticleCommentLike"("userId", "commentId");

-- AddForeignKey
ALTER TABLE "ArticleCommentLike" ADD CONSTRAINT "ArticleCommentLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArticleCommentLike" ADD CONSTRAINT "ArticleCommentLike_commentId_fkey" FOREIGN KEY ("commentId") REFERENCES "ArticleComment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
