ALTER TABLE "Product"
  ADD COLUMN "imageSourceName" TEXT,
  ADD COLUMN "imageSourceUrl" TEXT,
  ADD COLUMN "imageAttribution" TEXT,
  ADD COLUMN "imageSourceVerifiedAt" TIMESTAMP(3);
