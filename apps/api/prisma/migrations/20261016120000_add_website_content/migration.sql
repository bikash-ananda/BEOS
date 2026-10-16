CREATE TABLE "WebsiteContent" (
    "id" TEXT NOT NULL,
    "teamMembers" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "projects" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WebsiteContent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebsiteMedia" (
    "id" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WebsiteMedia_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "WebsiteMedia_storageKey_key" ON "WebsiteMedia"("storageKey");
CREATE INDEX "WebsiteMedia_uploadedById_createdAt_idx" ON "WebsiteMedia"("uploadedById", "createdAt");

ALTER TABLE "WebsiteMedia"
ADD CONSTRAINT "WebsiteMedia_uploadedById_fkey"
FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "Permission" ("id", "key", "description", "createdAt")
VALUES (
    'website_content_manage',
    'website-content.manage',
    'Manage public website team profiles, projects, and media',
    CURRENT_TIMESTAMP
)
ON CONFLICT ("key") DO UPDATE SET "description" = EXCLUDED."description";

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT "Role"."id", "Permission"."id"
FROM "Role"
CROSS JOIN "Permission"
WHERE "Role"."name" IN ('Super Admin', 'Director')
  AND "Permission"."key" = 'website-content.manage'
ON CONFLICT DO NOTHING;
