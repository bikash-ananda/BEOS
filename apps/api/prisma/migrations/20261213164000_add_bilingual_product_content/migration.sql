-- Add optional Nepali catalogue copy without changing existing English product records.
ALTER TABLE "Product"
  ADD COLUMN "nameNe" TEXT,
  ADD COLUMN "descriptionNe" TEXT;
