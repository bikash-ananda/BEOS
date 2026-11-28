-- Additive product catalogue fields. Existing stock and order records are preserved.
ALTER TABLE "Product"
  ADD COLUMN "slug" TEXT,
  ADD COLUMN "productType" TEXT NOT NULL DEFAULT 'Component',
  ADD COLUMN "brand" TEXT,
  ADD COLUMN "manufacturer" TEXT,
  ADD COLUMN "model" TEXT,
  ADD COLUMN "mpn" TEXT,
  ADD COLUMN "origin" TEXT,
  ADD COLUMN "imageUrl" TEXT,
  ADD COLUMN "specifications" JSONB,
  ADD COLUMN "currency" TEXT NOT NULL DEFAULT 'NPR',
  ADD COLUMN "warrantyMonths" INTEGER,
  ADD COLUMN "isPublished" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "Product_slug_key" ON "Product"("slug");
CREATE INDEX "Product_category_idx" ON "Product"("category");
CREATE INDEX "Product_isActive_isPublished_idx" ON "Product"("isActive", "isPublished");
CREATE INDEX "Product_name_idx" ON "Product"("name");
