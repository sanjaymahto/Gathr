-- Allow the same story URL across sources/users; cluster via storyGroupId instead.
DROP INDEX IF EXISTS "Article_canonicalUrl_key";

ALTER TABLE "Article" ADD COLUMN IF NOT EXISTS "storyGroupId" TEXT;

CREATE INDEX IF NOT EXISTS "Article_canonicalUrl_idx" ON "Article"("canonicalUrl");
CREATE INDEX IF NOT EXISTS "Article_storyGroupId_idx" ON "Article"("storyGroupId");

-- Seed storyGroupId for existing rows (self-group); ingest will merge future matches.
UPDATE "Article" SET "storyGroupId" = "id" WHERE "storyGroupId" IS NULL;
