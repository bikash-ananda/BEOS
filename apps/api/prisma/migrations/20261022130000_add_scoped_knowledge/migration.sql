CREATE TYPE "KnowledgeLanguage" AS ENUM (
  'EN', 'NE', 'ZH', 'JA', 'KO', 'RU', 'DE', 'FR', 'ES', 'IT', 'PT', 'AR', 'HI'
);

CREATE TYPE "KnowledgeSourceType" AS ENUM (
  'COMPANY', 'PROJECT', 'PRODUCT', 'FAQ', 'TECHNICAL', 'MANUAL',
  'DATASHEET', 'WEBSITE', 'UPLOADED_DOCUMENT'
);

CREATE TYPE "KnowledgeScope" AS ENUM ('COMPANY', 'BRANCH', 'DEPARTMENT');

CREATE TABLE "KnowledgeDocument" (
  "id" TEXT NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "description" VARCHAR(2000),
  "sourceType" "KnowledgeSourceType" NOT NULL,
  "language" "KnowledgeLanguage" NOT NULL,
  "content" TEXT NOT NULL,
  "fileId" TEXT,
  "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "isPublic" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "scope" "KnowledgeScope" NOT NULL DEFAULT 'COMPANY',
  "branchId" TEXT,
  "departmentId" TEXT,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KnowledgeDocument_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "KnowledgeDocument_scope_check" CHECK (
    ("scope" = 'COMPANY' AND "branchId" IS NULL AND "departmentId" IS NULL)
    OR ("scope" = 'BRANCH' AND "branchId" IS NOT NULL AND "departmentId" IS NULL)
    OR ("scope" = 'DEPARTMENT' AND "departmentId" IS NOT NULL AND "branchId" IS NULL)
  ),
  CONSTRAINT "KnowledgeDocument_fileId_fkey" FOREIGN KEY ("fileId")
    REFERENCES "FileRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "KnowledgeDocument_branchId_fkey" FOREIGN KEY ("branchId")
    REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "KnowledgeDocument_departmentId_fkey" FOREIGN KEY ("departmentId")
    REFERENCES "Department"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "KnowledgeDocument_createdById_fkey" FOREIGN KEY ("createdById")
    REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "KnowledgeChunk" (
  "id" TEXT NOT NULL,
  "documentId" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "chunkIndex" INTEGER NOT NULL,
  "language" "KnowledgeLanguage" NOT NULL,
  "searchText" TEXT NOT NULL,
  "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "KnowledgeChunk_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "KnowledgeChunk_documentId_fkey" FOREIGN KEY ("documentId")
    REFERENCES "KnowledgeDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "KnowledgeChunk_documentId_chunkIndex_key" UNIQUE ("documentId", "chunkIndex")
);

CREATE INDEX "KnowledgeDocument_scope_branchId_isActive_idx"
  ON "KnowledgeDocument"("scope", "branchId", "isActive");
CREATE INDEX "KnowledgeDocument_scope_departmentId_isActive_idx"
  ON "KnowledgeDocument"("scope", "departmentId", "isActive");
CREATE INDEX "KnowledgeDocument_isPublic_isActive_language_idx"
  ON "KnowledgeDocument"("isPublic", "isActive", "language");
CREATE INDEX "KnowledgeDocument_updatedAt_idx"
  ON "KnowledgeDocument"("updatedAt");
CREATE INDEX "KnowledgeChunk_language_idx"
  ON "KnowledgeChunk"("language");

INSERT INTO "Permission" ("id", "key", "description", "createdAt")
VALUES
  ('knowledge.read', 'knowledge.read', 'Read scoped company knowledge', CURRENT_TIMESTAMP),
  ('knowledge.manage', 'knowledge.manage', 'Manage company knowledge documents', CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO UPDATE
SET "description" = EXCLUDED."description";

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
CROSS JOIN "Permission" p
WHERE p."key" = 'knowledge.read'
  AND r."name" IN ('Super Admin', 'Director', 'Manager', 'Accountant', 'Engineer', 'Storekeeper', 'Technician', 'HR', 'Sales')
ON CONFLICT DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
CROSS JOIN "Permission" p
WHERE p."key" = 'knowledge.manage'
  AND r."name" IN ('Super Admin', 'Director', 'Manager')
ON CONFLICT DO NOTHING;
