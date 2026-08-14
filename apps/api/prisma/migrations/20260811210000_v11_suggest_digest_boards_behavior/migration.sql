-- CreateEnum
CREATE TYPE "UserEventType" AS ENUM (
  'ARTICLE_OPENED',
  'ARTICLE_PROGRESS',
  'ARTICLE_SAVED',
  'ARTICLE_UNSAVED',
  'ARTICLE_FAVORITED',
  'ARTICLE_UNFAVORITED',
  'SEARCH',
  'SOURCE_ADDED'
);

-- CreateTable
CREATE TABLE "UserEvent" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "UserEventType" NOT NULL,
    "articleId" TEXT,
    "sourceId" TEXT,
    "category" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "UserEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "UserBehaviorProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "topSources" JSONB NOT NULL DEFAULT '[]',
    "topCategories" JSONB NOT NULL DEFAULT '[]',
    "activeHours" JSONB NOT NULL DEFAULT '[]',
    "eventCount" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "UserBehaviorProfile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DailyDigest" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "articleIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DailyDigest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TopicBoard" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT,
    "feedMode" TEXT,
    "sourceId" TEXT,
    "query" TEXT,
    "sort" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TopicBoard_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX "UserEvent_userId_createdAt_idx" ON "UserEvent"("userId", "createdAt" DESC);
CREATE INDEX "UserEvent_userId_type_idx" ON "UserEvent"("userId", "type");
CREATE INDEX "UserEvent_userId_sourceId_idx" ON "UserEvent"("userId", "sourceId");
CREATE UNIQUE INDEX "UserBehaviorProfile_userId_key" ON "UserBehaviorProfile"("userId");
CREATE UNIQUE INDEX "DailyDigest_userId_date_key" ON "DailyDigest"("userId", "date");
CREATE INDEX "DailyDigest_userId_date_idx" ON "DailyDigest"("userId", "date" DESC);
CREATE UNIQUE INDEX "TopicBoard_userId_slug_key" ON "TopicBoard"("userId", "slug");
CREATE INDEX "TopicBoard_userId_idx" ON "TopicBoard"("userId");

-- FKs
ALTER TABLE "UserEvent" ADD CONSTRAINT "UserEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "UserBehaviorProfile" ADD CONSTRAINT "UserBehaviorProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DailyDigest" ADD CONSTRAINT "DailyDigest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TopicBoard" ADD CONSTRAINT "TopicBoard_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
