ALTER TABLE "AIAgent" ADD COLUMN "key" TEXT;
CREATE UNIQUE INDEX "AIAgent_key_key" ON "AIAgent"("key");
ALTER TABLE "AITask"
  ADD COLUMN "input" JSONB,
  ADD COLUMN "output" JSONB,
  ADD COLUMN "createdById" TEXT,
  ADD COLUMN "requiresApproval" BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX "AITask_createdById_createdAt_idx" ON "AITask"("createdById", "createdAt" DESC);
