CREATE TYPE "MasterPartCandidateStatus" AS ENUM ('PENDING', 'VERIFIED', 'REJECTED', 'LINKED');

CREATE TABLE "MasterPartCandidate" (
  "id" TEXT NOT NULL,
  "manufacturer" TEXT NOT NULL,
  "manufacturerNormalized" TEXT NOT NULL,
  "brand" TEXT,
  "mpn" TEXT NOT NULL,
  "mpnNormalized" TEXT NOT NULL,
  "model" TEXT,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "category" TEXT NOT NULL,
  "productType" TEXT NOT NULL DEFAULT 'Component',
  "imageUrl" TEXT,
  "datasheetUrl" TEXT,
  "specifications" JSONB,
  "sourceProvider" TEXT NOT NULL,
  "sourceRecordId" TEXT,
  "sourceUrl" TEXT,
  "licenceStatus" TEXT NOT NULL DEFAULT 'UNKNOWN',
  "verificationStatus" "MasterPartCandidateStatus" NOT NULL DEFAULT 'PENDING',
  "reviewNotes" TEXT,
  "linkedProductId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "MasterPartCandidate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "MasterPartCandidate_manufacturerNormalized_mpnNormalized_key"
ON "MasterPartCandidate"("manufacturerNormalized", "mpnNormalized");
CREATE UNIQUE INDEX "MasterPartCandidate_sourceProvider_sourceRecordId_key"
ON "MasterPartCandidate"("sourceProvider", "sourceRecordId");
CREATE INDEX "MasterPartCandidate_verificationStatus_category_idx"
ON "MasterPartCandidate"("verificationStatus", "category");
CREATE INDEX "MasterPartCandidate_manufacturerNormalized_mpnNormalized_idx"
ON "MasterPartCandidate"("manufacturerNormalized", "mpnNormalized");
CREATE INDEX "MasterPartCandidate_name_idx" ON "MasterPartCandidate"("name");
ALTER TABLE "MasterPartCandidate"
ADD CONSTRAINT "MasterPartCandidate_linkedProductId_fkey"
FOREIGN KEY ("linkedProductId") REFERENCES "Product"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
