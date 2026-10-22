import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type {
  KnowledgeLanguage,
  RagSearchRequest,
  RagSearchResult,
} from '../knowledge.types';

@Injectable()
export class RetrievalService {
  private readonly logger = new Logger(RetrievalService.name);

  constructor(private readonly prisma: PrismaService) {}

  async search(request: RagSearchRequest): Promise<RagSearchResult[]> {
    const query = request.query.trim();

    if (!query) {
      return [];
    }

    const limit = Math.min(Math.max(request.limit ?? 8, 1), 20);

    const language = request.language?.toUpperCase() as
      KnowledgeLanguage | undefined;

    try {
      const results = await this.prisma.$queryRaw<
        Array<{
          chunkId: string;
          documentId: string;
          content: string;
          title: string;
          sourceType: string;
          language: string;
          score: number;
        }>
      >`
        SELECT
          kc."id" AS "chunkId",
          kc."documentId" AS "documentId",
          kc."content" AS "content",
          kd."title" AS "title",
          kd."sourceType"::text AS "sourceType",
          kd."language"::text AS "language",
          (
            CASE
              WHEN LOWER(kc."content") LIKE LOWER(${`%${query}%`})
              THEN 1.0
              ELSE 0.0
            END
          ) AS "score"
        FROM "KnowledgeChunk" kc
        INNER JOIN "KnowledgeDocument" kd
          ON kd."id" = kc."documentId"
        WHERE
          kd."isActive" = true
          AND (
            ${request.publicOnly ?? false} = false
            OR kd."isPublic" = true
          )
          AND (
            ${request.canReadAll ?? false} = true
            OR kd."scope"::text = 'COMPANY'
            OR (kd."scope"::text = 'BRANCH' AND kd."branchId" = ${request.branchId ?? null})
            OR (kd."scope"::text = 'DEPARTMENT' AND kd."departmentId" = ${request.departmentId ?? null})
          )
          AND (
            ${language ?? null}::"KnowledgeLanguage" IS NULL
            OR kd."language" = ${language ?? 'EN'}::"KnowledgeLanguage"
          )
          AND (
            LOWER(kc."content") LIKE LOWER(${`%${query}%`})
            OR LOWER(kd."title") LIKE LOWER(${`%${query}%`})
          )
        ORDER BY "score" DESC, kd."updatedAt" DESC
        LIMIT ${limit}
      `;

      return results.map((result) => ({
        chunkId: result.chunkId,
        documentId: result.documentId,
        content: result.content,
        score: Number(result.score),
        title: result.title,
        sourceType:
          result.sourceType.toLowerCase() as RagSearchResult['sourceType'],
        language: result.language.toLowerCase() as RagSearchResult['language'],
      }));
    } catch (error) {
      this.logger.error(
        'Knowledge retrieval failed',
        error instanceof Error ? error.stack : String(error),
      );

      throw error;
    }
  }
}
