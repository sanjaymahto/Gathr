-- AlterTable
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;
ALTER TABLE "User" ADD COLUMN "onboardingCompletedAt" TIMESTAMP(3);

-- Backfill existing users with bcrypt hash for demo1234
UPDATE "User"
SET "passwordHash" = '$2b$10$4aaHSnsm2PMZAeYanhiLsOdr2fv9Y3weZo2DMwxtDlW9XAD/ArV2K'
WHERE "passwordHash" IS NULL;

ALTER TABLE "User" ALTER COLUMN "passwordHash" SET NOT NULL;
