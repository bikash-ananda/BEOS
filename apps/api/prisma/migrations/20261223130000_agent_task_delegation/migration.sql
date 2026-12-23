ALTER TABLE "AITask"
  ADD COLUMN "parentTaskId" TEXT;

CREATE INDEX "AITask_parentTaskId_createdAt_idx"
  ON "AITask"("parentTaskId", "createdAt");

ALTER TABLE "AITask"
  ADD CONSTRAINT "AITask_parentTaskId_fkey"
  FOREIGN KEY ("parentTaskId") REFERENCES "AITask"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
