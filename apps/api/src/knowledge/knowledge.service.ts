import {
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";
import { ChunkingService } from "./rag/chunking.service";
import { DocumentIngestionService } from "./ingestion/document-ingestion.service";
import type {
  KnowledgeLanguage,
  KnowledgeSourceType,
} from "./knowledge.types";

export interface CreateKnowledgeDocumentInput {
  title: string;
  description?: string;
  sourceType: KnowledgeSourceType;
  language: KnowledgeLanguage;
  content: string;
  fileId?: string;
  metadata?: Record<string, unknown>;
  isPublic?: boolean;
}

@Injectable()
export class KnowledgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chunking: ChunkingService,
    private readonly ingestion: DocumentIngestionService,
  ) {}

  async createDocument(
    input: CreateKnowledgeDocumentInput,
    createdById?: string,
  ) {
    const documentId = randomUUID();

    const chunks = this.chunking.split(input.content);

    await this.prisma.$executeRaw`
      INSERT INTO "KnowledgeDocument" (
        "id",
        "title",
        "description",
        "sourceType",
        "language",
        "content",
        "fileId",
        "metadata",
        "isPublic",
        "isActive",
        "createdById",
        "createdAt",
        "updatedAt"
      )
      VALUES (
        ${documentId},
        ${input.title},
        ${input.description ?? null},
        ${input.sourceType.toUpperCase()},
        ${input.language.toUpperCase()},
        ${input.content},
        ${input.fileId ?? null},
        ${JSON.stringify(input.metadata ?? {})}::jsonb,
        ${input.isPublic ?? false},
        true,
        ${createdById ?? null},
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
      )
    `;

    for (const chunk of chunks) {
      await this.prisma.$executeRaw`
        INSERT INTO "KnowledgeChunk" (
          "id",
          "documentId",
          "content",
          "chunkIndex",
          "language",
          "searchText",
          "metadata",
          "createdAt"
        )
        VALUES (
          ${randomUUID()},
          ${documentId},
          ${chunk.content},
          ${chunk.index},
          ${input.language.toUpperCase()},
          ${chunk.content.toLowerCase()},
          ${JSON.stringify({})}::jsonb,
          CURRENT_TIMESTAMP
        )
      `;
    }

    return this.getDocument(documentId);
  }

  async createDocumentFromFile(
    fileId: string,
    input: {
      title?: string;
      description?: string;
      sourceType: KnowledgeSourceType;
      language: KnowledgeLanguage;
      metadata?: Record<string, unknown>;
      isPublic?: boolean;
    },
    createdById?: string,
  ) {
    const parsed = await this.ingestion.ingestFile(fileId);

    return this.createDocument(
      {
        title: input.title?.trim() || parsed.originalName,
        description: input.description,
        sourceType: input.sourceType,
        language: input.language,
        content: parsed.text,
        fileId,
        metadata: {
          ...(input.metadata ?? {}),
          originalName: parsed.originalName,
          mimeType: parsed.mimeType,
        },
        isPublic: input.isPublic,
      },
      createdById,
    );
  }

  async getDocument(id: string) {
    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        title: string;
        description: string | null;
        sourceType: string;
        language: string;
        content: string;
        fileId: string | null;
        metadata: unknown;
        isPublic: boolean;
        isActive: boolean;
        createdById: string | null;
        createdAt: Date;
        updatedAt: Date;
      }>
    >`
      SELECT
        "id",
        "title",
        "description",
        "sourceType",
        "language",
        "content",
        "fileId",
        "metadata",
        "isPublic",
        "isActive",
        "createdById",
        "createdAt",
        "updatedAt"
      FROM "KnowledgeDocument"
      WHERE "id" = ${id}
      LIMIT 1
    `;

    const document = rows[0];

    if (!document) {
      throw new NotFoundException("Knowledge document not found");
    }

    const chunks = await this.prisma.$queryRaw<
      Array<{
        id: string;
        documentId: string;
        content: string;
        chunkIndex: number;
        language: string;
        metadata: unknown;
      }>
    >`
      SELECT
        "id",
        "documentId",
        "content",
        "chunkIndex",
        "language",
        "metadata"
      FROM "KnowledgeChunk"
      WHERE "documentId" = ${id}
      ORDER BY "chunkIndex" ASC
    `;

    return {
      ...document,
      chunks,
    };
  }

  async listDocuments(options?: {
    language?: KnowledgeLanguage;
    publicOnly?: boolean;
  }) {
    const language = options?.language?.toUpperCase() ?? null;
    const publicOnly = options?.publicOnly ?? false;

    return this.prisma.$queryRaw<
      Array<{
        id: string;
        title: string;
        description: string | null;
        sourceType: string;
        language: string;
        fileId: string | null;
        isPublic: boolean;
        isActive: boolean;
        createdAt: Date;
        updatedAt: Date;
      }>
    >`
      SELECT
        "id",
        "title",
        "description",
        "sourceType",
        "language",
        "fileId",
        "isPublic",
        "isActive",
        "createdAt",
        "updatedAt"
      FROM "KnowledgeDocument"
      WHERE "isActive" = true
        AND (
          ${language}::"KnowledgeLanguage" IS NULL
          OR "language" = ${language}::"KnowledgeLanguage"
        )
        AND (
          ${publicOnly} = false
          OR "isPublic" = true
        )
      ORDER BY "createdAt" DESC
    `;
  }

  async deleteDocument(id: string) {
    const result = await this.prisma.$executeRaw`
      UPDATE "KnowledgeDocument"
      SET
        "isActive" = false,
        "updatedAt" = CURRENT_TIMESTAMP
      WHERE "id" = ${id}
    `;

    if (result === 0) {
      throw new NotFoundException("Knowledge document not found");
    }

    return {
      success: true,
      id,
    };
  }
}
