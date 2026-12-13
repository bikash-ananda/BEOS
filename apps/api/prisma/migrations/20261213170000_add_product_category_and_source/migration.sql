-- Add localized category labels and a staff-only source classification.
ALTER TABLE "Product"
  ADD COLUMN "categoryNe" TEXT,
  ADD COLUMN "productSource" TEXT;
