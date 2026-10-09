-- CreateEnum
CREATE TYPE "KnowledgeSourceType" AS ENUM (
    'COMPANY',
    'PROJECT',
    'PRODUCT',
    'FAQ',
    'TECHNICAL',
    'MANUAL',
    'DATASHEET',
    'WEBSITE',
    'UPLOADED_DOCUMENT'
);

-- CreateEnum
CREATE TYPE "KnowledgeLanguage" AS ENUM (
    'EN',
    'NE',
    'ZH',
    'JA',
    'KO',
    'RU',
    'DE',
    'FR',
    'ES',
    'IT',
    'PT',
    'AR',
    'HI'
);

-- CreateTable
CREATE TABLE "KnowledgeDocument" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sourceType" "KnowledgeSourceType" NOT NULL,
    "language" "KnowledgeLanguage" NOT NULL DEFAULT 'EN',
    "content" TEXT NOT NULL DEFAULT '',
    "fileId" TEXT,
    "metadata" JSONB,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KnowledgeDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeChunk" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "language" "KnowledgeLanguage" NOT NULL,
    "searchText" TEXT NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeChunk_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeSource" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "sourceRef" TEXT,
    "label" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KnowledgeQuery" (
    "id" TEXT NOT NULL,
    "query" TEXT NOT NULL,
    "language" "KnowledgeLanguage" NOT NULL DEFAULT 'EN',
    "userId" TEXT,
    "conversationId" TEXT,
    "resultCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KnowledgeQuery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KnowledgeDocument_sourceType_language_isPublic_isActive_idx"
ON "KnowledgeDocument"("sourceType", "language", "isPublic", "isActive");

-- CreateIndex
CREATE INDEX "KnowledgeDocument_createdAt_idx"
ON "KnowledgeDocument"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "KnowledgeDocument_fileId_key"
ON "KnowledgeDocument"("fileId");

-- CreateIndex
CREATE INDEX "KnowledgeChunk_documentId_chunkIndex_idx"
ON "KnowledgeChunk"("documentId", "chunkIndex");

-- CreateIndex
CREATE INDEX "KnowledgeChunk_language_idx"
ON "KnowledgeChunk"("language");

-- CreateIndex
CREATE INDEX "KnowledgeSource_documentId_idx"
ON "KnowledgeSource"("documentId");

-- CreateIndex
CREATE INDEX "KnowledgeQuery_language_createdAt_idx"
ON "KnowledgeQuery"("language", "createdAt");

-- CreateIndex
CREATE INDEX "KnowledgeQuery_userId_createdAt_idx"
ON "KnowledgeQuery"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "KnowledgeDocument"
ADD CONSTRAINT "KnowledgeDocument_fileId_fkey"
FOREIGN KEY ("fileId") REFERENCES "FileRecord"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeDocument"
ADD CONSTRAINT "KnowledgeDocument_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeChunk"
ADD CONSTRAINT "KnowledgeChunk_documentId_fkey"
FOREIGN KEY ("documentId") REFERENCES "KnowledgeDocument"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeSource"
ADD CONSTRAINT "KnowledgeSource_documentId_fkey"
FOREIGN KEY ("documentId") REFERENCES "KnowledgeDocument"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KnowledgeQuery"
ADD CONSTRAINT "KnowledgeQuery_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
