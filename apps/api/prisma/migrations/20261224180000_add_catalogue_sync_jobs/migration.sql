CREATE TABLE "CatalogueSyncJob" (
  "id" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "candidateId" TEXT,
  "action" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "payload" JSONB,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastError" TEXT,
  "leaseUntil" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CatalogueSyncJob_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CatalogueSyncJob_action_check" CHECK ("action" IN ('PUBLISH', 'UNPUBLISH')),
  CONSTRAINT "CatalogueSyncJob_status_check" CHECK ("status" IN ('PENDING', 'PROCESSING', 'FAILED', 'SYNCED'))
);
CREATE UNIQUE INDEX "CatalogueSyncJob_productId_key" ON "CatalogueSyncJob"("productId");
CREATE INDEX "CatalogueSyncJob_status_updatedAt_idx" ON "CatalogueSyncJob"("status", "updatedAt");
ALTER TABLE "CatalogueSyncJob" ADD CONSTRAINT "CatalogueSyncJob_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
