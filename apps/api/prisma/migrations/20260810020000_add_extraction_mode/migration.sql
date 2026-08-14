-- CreateEnum
CREATE TYPE "ExtractionMode" AS ENUM ('DIRECT', 'DIGEST', 'LISTING');

-- AlterTable
ALTER TABLE "Source" ADD COLUMN "extractionMode" "ExtractionMode" NOT NULL DEFAULT 'DIRECT';
