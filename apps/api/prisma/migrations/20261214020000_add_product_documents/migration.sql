CREATE TYPE "ProductDocumentType" AS ENUM (
  'DATASHEET',
  'USER_MANUAL',
  'PINOUT',
  'WIRING_DIAGRAM',
  'FIRMWARE',
  'LIBRARY',
  'SAMPLE_CODE',
  'OTHER'
);

CREATE TYPE "ProductDocumentLocale" AS ENUM ('EN', 'NE', 'BILINGUAL');

CREATE TABLE "ProductDocument" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "fileId" TEXT NOT NULL,
  "documentType" "ProductDocumentType" NOT NULL,
  "title" TEXT NOT NULL,
  "titleNe" TEXT,
  "locale" "ProductDocumentLocale" NOT NULL DEFAULT 'EN',
  "isPublic" BOOLEAN NOT NULL DEFAULT false,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ProductDocument_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProductDocument_fileId_key" ON "ProductDocument"("fileId");
CREATE INDEX "ProductDocument_productId_isPublic_sortOrder_idx"
  ON "ProductDocument"("productId", "isPublic", "sortOrder");

ALTER TABLE "ProductDocument"
  ADD CONSTRAINT "ProductDocument_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProductDocument"
  ADD CONSTRAINT "ProductDocument_fileId_fkey"
  FOREIGN KEY ("fileId") REFERENCES "FileRecord"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
