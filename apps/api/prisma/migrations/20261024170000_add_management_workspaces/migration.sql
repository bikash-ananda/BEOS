ALTER TYPE "ProjectCostCategory" ADD VALUE IF NOT EXISTS 'ELECTRONIC_COMPONENT';

ALTER TABLE "Project"
ADD COLUMN "siteLatitude" DOUBLE PRECISION,
ADD COLUMN "siteLongitude" DOUBLE PRECISION;

ALTER TABLE "WebsiteContent"
ADD COLUMN "landing" JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE "GLEntry"
ADD COLUMN "entryDate" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE INDEX "GLEntry_entryDate_idx" ON "GLEntry"("entryDate");

CREATE TABLE "ProjectDailyReport" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "reportDate" DATE NOT NULL,
    "progressPercent" INTEGER NOT NULL,
    "workCompleted" TEXT NOT NULL,
    "nextDayPlan" TEXT NOT NULL,
    "laborCount" INTEGER,
    "materialsUsed" TEXT,
    "blockers" TEXT,
    "safetyNotes" TEXT,
    "weather" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectDailyReport_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ProjectDailyReport_projectId_reportDate_key"
ON "ProjectDailyReport"("projectId", "reportDate");

CREATE INDEX "ProjectDailyReport_createdById_reportDate_idx"
ON "ProjectDailyReport"("createdById", "reportDate");

ALTER TABLE "ProjectDailyReport"
ADD CONSTRAINT "ProjectDailyReport_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectDailyReport"
ADD CONSTRAINT "ProjectDailyReport_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
