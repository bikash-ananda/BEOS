import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { FilesService } from '../files/files.service';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { ChunkingService } from './rag/chunking.service';
import { DocumentIngestionService } from './ingestion/document-ingestion.service';
import type {
  KnowledgeLanguage,
  KnowledgeScope,
  KnowledgeSourceType,
} from './knowledge.types';

export interface CreateKnowledgeDocumentInput {
  title: string;
  description?: string;
  sourceType: KnowledgeSourceType;
  language: KnowledgeLanguage;
  content: string;
  fileId?: string;
  metadata?: Record<string, unknown>;
  isPublic?: boolean;
  scope?: KnowledgeScope;
  branchId?: string;
  departmentId?: string;
}

@Injectable()
export class KnowledgeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly chunking: ChunkingService,
    private readonly ingestion: DocumentIngestionService,
    private readonly files: FilesService,
    private readonly audit: AuditService,
  ) {}

  async createDocument(
    input: CreateKnowledgeDocumentInput,
    user: AuthenticatedUser,
  ) {
    if (input.fileId) await this.files.assertReadable(user, input.fileId);
    const documentId = randomUUID();
    const scope = await this.resolveScope(input, user);
    const chunks = this.chunking.split(input.content);

    await this.prisma.$transaction(async (transaction) => {
      await transaction.$executeRaw`
        INSERT INTO "KnowledgeDocument" (
          "id", "title", "description", "sourceType", "language", "content",
          "fileId", "metadata", "isPublic", "isActive", "scope", "branchId",
          "departmentId", "createdById", "createdAt", "updatedAt"
        )
        VALUES (
          ${documentId}, ${input.title.trim()}, ${input.description?.trim() ?? null},
          ${input.sourceType.toUpperCase()}::"KnowledgeSourceType",
          ${input.language.toUpperCase()}::"KnowledgeLanguage",
          ${input.content}, ${input.fileId ?? null},
          ${JSON.stringify(input.metadata ?? {})}::jsonb,
          ${input.isPublic ?? false}, true,
          ${scope.scope.toUpperCase()}::"KnowledgeScope",
          ${scope.branchId}, ${scope.departmentId}, ${user.id},
          CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
        )
      `;

      for (const chunk of chunks) {
        await transaction.$executeRaw`
          INSERT INTO "KnowledgeChunk" (
            "id", "documentId", "content", "chunkIndex", "language",
            "searchText", "metadata", "createdAt"
          )
          VALUES (
            ${randomUUID()}, ${documentId}, ${chunk.content}, ${chunk.index},
            ${input.language.toUpperCase()}::"KnowledgeLanguage",
            ${chunk.content.toLowerCase()}, ${JSON.stringify({})}::jsonb,
            CURRENT_TIMESTAMP
          )
        `;
      }

      await this.audit.record(
        {
          action: 'knowledge.document_created',
          entityType: 'KnowledgeDocument',
          entityId: documentId,
          userId: user.id,
          metadata: {
            sourceType: input.sourceType,
            language: input.language,
            scope: scope.scope,
            branchId: scope.branchId,
            departmentId: scope.departmentId,
            isPublic: input.isPublic ?? false,
          },
        },
        transaction,
      );
    });

    return this.getDocument(documentId, user);
  }

  async createDocumentFromFile(
    fileId: string,
    input: Omit<
      CreateKnowledgeDocumentInput,
      'title' | 'content' | 'fileId'
    > & {
      title?: string;
    },
    user: AuthenticatedUser,
  ) {
    await this.files.assertReadable(user, fileId);
    const parsed = await this.ingestion.ingestFile(fileId);

    return this.createDocument(
      {
        ...input,
        title: input.title?.trim() || parsed.originalName,
        content: parsed.text,
        fileId,
        metadata: {
          ...(input.metadata ?? {}),
          originalName: parsed.originalName,
          mimeType: parsed.mimeType,
        },
      },
      user,
    );
  }

  async getDocument(id: string, user: AuthenticatedUser) {
    const visibility = this.visibility(user);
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
        scope: string;
        branchId: string | null;
        departmentId: string | null;
        createdById: string | null;
        createdAt: Date;
        updatedAt: Date;
      }>
    >`
      SELECT
        "id", "title", "description", "sourceType"::text AS "sourceType",
        "language"::text AS "language", "content", "fileId", "metadata",
        "isPublic", "isActive", "scope"::text AS "scope", "branchId",
        "departmentId", "createdById", "createdAt", "updatedAt"
      FROM "KnowledgeDocument"
      WHERE "id" = ${id}
        AND "isActive" = true
        AND (
          ${visibility.canReadAll} = true
          OR "scope"::text = 'COMPANY'
          OR ("scope"::text = 'BRANCH' AND "branchId" = ${visibility.branchId})
          OR ("scope"::text = 'DEPARTMENT' AND "departmentId" = ${visibility.departmentId})
        )
      LIMIT 1
    `;

    const document = rows[0];
    if (!document) throw new NotFoundException('Knowledge document not found');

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
      SELECT "id", "documentId", "content", "chunkIndex",
        "language"::text AS "language", "metadata"
      FROM "KnowledgeChunk"
      WHERE "documentId" = ${id}
      ORDER BY "chunkIndex" ASC
    `;

    return { ...document, chunks };
  }

  async listDocuments(
    user: AuthenticatedUser,
    options?: { language?: KnowledgeLanguage; publicOnly?: boolean },
  ) {
    const visibility = this.visibility(user);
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
        scope: string;
        branchId: string | null;
        departmentId: string | null;
        createdAt: Date;
        updatedAt: Date;
      }>
    >`
      SELECT
        "id", "title", "description", "sourceType"::text AS "sourceType",
        "language"::text AS "language", "fileId", "isPublic", "isActive",
        "scope"::text AS "scope", "branchId", "departmentId", "createdAt", "updatedAt"
      FROM "KnowledgeDocument"
      WHERE "isActive" = true
        AND (
          ${visibility.canReadAll} = true
          OR "scope"::text = 'COMPANY'
          OR ("scope"::text = 'BRANCH' AND "branchId" = ${visibility.branchId})
          OR ("scope"::text = 'DEPARTMENT' AND "departmentId" = ${visibility.departmentId})
        )
        AND (
          ${language}::"KnowledgeLanguage" IS NULL
          OR "language" = ${language}::"KnowledgeLanguage"
        )
        AND (${publicOnly} = false OR "isPublic" = true)
      ORDER BY "createdAt" DESC
    `;
  }

  async deleteDocument(id: string, user: AuthenticatedUser) {
    const visibility = this.visibility(user);
    await this.prisma.$transaction(async (transaction) => {
      const result = await transaction.$executeRaw`
        UPDATE "KnowledgeDocument"
        SET "isActive" = false, "updatedAt" = CURRENT_TIMESTAMP
        WHERE "id" = ${id}
          AND "isActive" = true
          AND (
            ${visibility.canReadAll} = true
            OR "scope"::text = 'COMPANY'
            OR ("scope"::text = 'BRANCH' AND "branchId" = ${visibility.branchId})
            OR ("scope"::text = 'DEPARTMENT' AND "departmentId" = ${visibility.departmentId})
          )
      `;

      if (result === 0)
        throw new NotFoundException('Knowledge document not found');
      await this.audit.record(
        {
          action: 'knowledge.document_archived',
          entityType: 'KnowledgeDocument',
          entityId: id,
          userId: user.id,
        },
        transaction,
      );
    });

    return { success: true, id };
  }

  private visibility(user: AuthenticatedUser) {
    return {
      canReadAll: user.permissions.includes(PERMISSION_KEYS.knowledgeManage),
      branchId: user.branch?.id ?? null,
      departmentId: user.department?.id ?? null,
    };
  }

  private async resolveScope(
    input: CreateKnowledgeDocumentInput,
    user: AuthenticatedUser,
  ): Promise<{
    scope: KnowledgeScope;
    branchId: string | null;
    departmentId: string | null;
  }> {
    const scope = input.scope ?? 'company';
    if (scope === 'company') {
      if (input.branchId || input.departmentId) {
        throw new BadRequestException(
          'Company knowledge cannot include a branch or department',
        );
      }
      return { scope, branchId: null, departmentId: null };
    }

    if (!user.permissions.includes(PERMISSION_KEYS.knowledgeManage)) {
      throw new BadRequestException(
        'Only knowledge managers can assign a narrower scope',
      );
    }

    if (scope === 'branch') {
      if (!input.branchId || input.departmentId) {
        throw new BadRequestException('Branch knowledge requires one branch');
      }
      const branch = await this.prisma.branch.findUnique({
        where: { id: input.branchId },
        select: { id: true },
      });
      if (!branch) throw new BadRequestException('Branch is unavailable');
      return { scope, branchId: branch.id, departmentId: null };
    }

    if (!input.departmentId || input.branchId) {
      throw new BadRequestException(
        'Department knowledge requires one department',
      );
    }
    const department = await this.prisma.department.findUnique({
      where: { id: input.departmentId },
      select: { id: true },
    });
    if (!department) throw new BadRequestException('Department is unavailable');
    return { scope, branchId: null, departmentId: department.id };
  }
}
