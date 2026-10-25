import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { Environment } from '../config/environment';
import { PrismaService } from '../prisma/prisma.service';
import { OllamaService } from './ollama.service';

export type PublicKnowledgeSource = {
  id: string;
  title: string;
  content: string;
  score: number;
};

type KnowledgeRow = {
  chunkId: string;
  title: string;
  content: string;
};

type SearchDocument = Omit<PublicKnowledgeSource, 'score'>;

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'how',
  'i', 'in', 'is', 'it', 'me', 'of', 'on', 'or', 'our', 'the', 'to', 'we',
  'what', 'when', 'where', 'which', 'who', 'with', 'you', 'your',
]);

const CONTACT_SOURCE: SearchDocument = {
  id: 'website:contact',
  title: 'Mitra contact information',
  content:
    'Mitra is based in Pokhara, Nepal. Contact the team at bikashengineering100@gmail.com or mitra.org.np@gmail.com. Call or WhatsApp +9779768004157. Website: https://mitrasolution.com.np.',
};

const SERVICES_SOURCE: SearchDocument = {
  id: 'website:services',
  title: 'Mitra software, IT and engineering services',
  content: [
    'Mitra provides engineering and technology services from Pokhara, Nepal.',
    'Software and IT engineering: web applications, responsive websites, internal business tools, database-backed workflows, APIs, system integrations, software planning, testing, documentation and maintenance support.',
    'Electrical engineering: power systems, distribution, controls, solar and energy monitoring.',
    'Electronics and embedded systems: circuit and PCB design, microcontroller firmware, sensor interfaces, prototyping and testing.',
    'IoT and automation: connected devices, sensors, dashboards, alerts and monitoring systems.',
    'Mechanical engineering: machine design, 3D models, technical drawings and fabrication planning.',
    'Civil, structural and architecture services: design and documentation for buildings and infrastructure.',
    'Research and development: feasibility studies, prototypes, testing and pilot work.',
    'Each project scope, fee, availability and delivery schedule must be confirmed by the Mitra team. The assistant must not make these commitments.',
  ].join('\n'),
};

@Injectable()
export class PublicKnowledgeService {
  private readonly logger = new Logger(PublicKnowledgeService.name);
  private readonly embeddingCache = new Map<string, number[]>();
  private readonly authSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly ollama: OllamaService,
    config: ConfigService<Environment, true>,
  ) {
    this.authSecret = config.get('AUTH_ACCESS_SECRET', { infer: true });
  }

  async search(
    query: string,
    language: string,
  ): Promise<PublicKnowledgeSource[]> {
    const documents = await this.publicDocuments(language);
    if (!documents.length) return [];

    const feedback = await this.feedbackWeights(documents.map(({ id }) => id));

    try {
      const queryVector = (await this.ollama.embed([query]))[0];
      const vectors = await this.embeddingsFor(documents);
      return documents
        .map((document, index) => ({
          ...document,
          score:
            this.cosineSimilarity(queryVector, vectors[index]) +
            (feedback.get(document.id) ?? 0),
        }))
        .sort((first, second) => second.score - first.score)
        .slice(0, 5)
        .filter(({ score }) => score > 0.12);
    } catch {
      this.logger.warn('Semantic search is unavailable; using keyword retrieval.');
      return this.keywordSearch(query, documents, feedback);
    }
  }

  async recordFeedback(
    sourceIds: string[],
    helpful: boolean,
    ipAddress: string,
    userAgent: string,
  ) {
    const visitorKey = createHmac('sha256', this.authSecret)
      .update(`${ipAddress}\n${userAgent.slice(0, 300)}`)
      .digest('hex');
    const ids = [...new Set(sourceIds)].slice(0, 8);
    if (!ids.length) return;
    await this.prisma.$transaction(
      ids.map((sourceId) =>
        this.prisma.publicChatFeedback.upsert({
          where: { sourceId_visitorKey: { sourceId, visitorKey } },
          create: { sourceId, visitorKey, helpful },
          update: { helpful, createdAt: new Date() },
        }),
      ),
    );
  }

  private async publicDocuments(language: string): Promise<SearchDocument[]> {
    const knowledge = await this.prisma.$queryRaw<KnowledgeRow[]>`
      SELECT
        kc."id" AS "chunkId",
        kd."title" AS "title",
        kc."content" AS "content"
      FROM "KnowledgeChunk" kc
      INNER JOIN "KnowledgeDocument" kd ON kd."id" = kc."documentId"
      WHERE kd."isActive" = true
        AND kd."isPublic" = true
        AND kd."scope"::text = 'COMPANY'
        AND kd."language"::text IN (${language.toUpperCase()}, 'EN')
      ORDER BY kd."updatedAt" DESC, kc."chunkIndex" ASC
      LIMIT 180
    `;

    const content = await this.prisma.websiteContent.findUnique({
      where: { id: 'public' },
      select: { teamMembers: true, projects: true },
    });
    const teamMembers = this.asRecords(content?.teamMembers).filter(
      (member) => member.published === true,
    );
    const projects = this.asRecords(content?.projects).filter(
      (project) => project.published === true,
    );
    const websiteDocuments: SearchDocument[] = [
      ...projects.map((project) => ({
        id: `website:project:${this.safeId(project.id)}`,
        title: this.safeText(project.title, 160) || 'Mitra project',
        content: [
          this.safeText(project.title, 1_200),
          this.safeText(project.category, 1_200),
          this.safeText(project.status, 1_200),
          this.safeText(project.description, 2_000),
          this.stringList(project.technologies),
        ]
          .filter(Boolean)
          .join('\n')
          .slice(0, 3_500),
      })),
      ...teamMembers.map((member) => ({
        id: `website:team:${this.safeId(member.id)}`,
        title: this.safeText(member.name, 120) || 'Mitra team member',
        content: [
          member.name,
          member.position,
          member.department,
          member.specialization,
          member.description,
        ]
          .map((value) => this.safeText(value, 1_200))
          .filter(Boolean)
          .join('\n')
          .slice(0, 3_000),
      })),
    ];
    const documents: SearchDocument[] = [
      CONTACT_SOURCE,
      SERVICES_SOURCE,
      ...websiteDocuments,
      ...knowledge.map((row) => ({
        id: `knowledge:${row.chunkId}`,
        title: this.safeText(row.title, 200) || 'Company knowledge',
        content: this.safeText(row.content, 3_500),
      })),
    ];
    return documents
      .filter((document) => document.content.length > 0)
      .slice(0, 220);
  }

  private async feedbackWeights(sourceIds: string[]) {
    if (!sourceIds.length) return new Map<string, number>();
    const rows = await this.prisma.$queryRaw<
      Array<{ sourceId: string; helpful: bigint; total: bigint }>
    >`
      SELECT
        "sourceId",
        COUNT(*) FILTER (WHERE "helpful" = true) AS "helpful",
        COUNT(*) AS "total"
      FROM "PublicChatFeedback"
      WHERE "sourceId" IN (${Prisma.join(sourceIds)})
      GROUP BY "sourceId"
    `;
    return new Map(
      rows.map((row) => {
        const helpful = Number(row.helpful);
        const total = Number(row.total);
        return [row.sourceId, ((2 * helpful - total) / (total + 5)) * 0.16];
      }),
    );
  }

  private async embeddingsFor(documents: SearchDocument[]) {
    const keys = documents.map((document) =>
      createHash('sha256')
        .update(`${document.id}\n${document.title}\n${document.content}`)
        .digest('hex'),
    );
    const missing = documents
      .map((document, index) => ({ document, key: keys[index] }))
      .filter(({ key }) => !this.embeddingCache.has(key));
    if (missing.length) {
      const generated = await this.ollama.embed(
        missing.map(({ document }) => `${document.title}\n${document.content}`),
      );
      for (const [index, { key }] of missing.entries()) {
        if (this.embeddingCache.size >= 3_000) {
          const oldest = this.embeddingCache.keys().next();
          if (!oldest.done) this.embeddingCache.delete(oldest.value);
        }
        this.embeddingCache.set(key, generated[index]);
      }
    }
    return keys.map((key) => this.embeddingCache.get(key) ?? []);
  }

  private cosineSimilarity(first: number[], second: number[]) {
    if (first.length !== second.length) return 0;
    let dot = 0;
    let firstMagnitude = 0;
    let secondMagnitude = 0;
    for (let index = 0; index < first.length; index += 1) {
      dot += first[index] * second[index];
      firstMagnitude += first[index] ** 2;
      secondMagnitude += second[index] ** 2;
    }
    const denominator = Math.sqrt(firstMagnitude) * Math.sqrt(secondMagnitude);
    return denominator > 0 ? dot / denominator : 0;
  }

  private keywordSearch(
    query: string,
    documents: SearchDocument[],
    feedback: Map<string, number>,
  ): PublicKnowledgeSource[] {
    const terms = new Set(this.searchTerms(query));
    if (!terms.size) return [];
    return documents
      .map((document) => {
        const documentTerms = new Set(
          this.searchTerms(`${document.title}\n${document.content}`),
        );
        const matches = [...terms].filter((term) => documentTerms.has(term)).length;
        return {
          ...document,
          score: matches / terms.size + (feedback.get(document.id) ?? 0),
        };
      })
      .sort((first, second) => second.score - first.score)
      .slice(0, 5)
      .filter(({ score }) => score > 0.12);
  }

  private searchTerms(value: string): string[] {
    const words: string[] = value
      .normalize('NFKC')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [];
    return words.flatMap<string>((word) => {
      if (STOP_WORDS.has(word)) return [];
      if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(word)) {
        const characters: string[] = Array.from(word);
        return characters.length > 1
          ? characters.slice(0, -1).map((character, index) => character + characters[index + 1])
          : characters;
      }
      return [word];
    });
  }

  private asRecords(value: Prisma.JsonValue | null | undefined) {
    return Array.isArray(value)
      ? value.filter(
          (item): item is Prisma.JsonObject =>
            typeof item === 'object' && item !== null && !Array.isArray(item),
        )
      : [];
  }

  private safeId(value: unknown) {
    return (
      this.safeText(value, 80).replace(/[^A-Za-z0-9._:-]/g, '_') || 'unknown'
    );
  }

  private safeText(value: unknown, maxLength: number) {
    if (typeof value !== 'string') return '';
    const sanitized = Array.from(value)
      .filter((character) => {
        const code = character.charCodeAt(0);
        return !(
          code <= 8 ||
          code === 11 ||
          code === 12 ||
          (code >= 14 && code <= 31)
        );
      })
      .join('');
    return sanitized.trim().slice(0, maxLength);
  }

  private stringList(value: unknown) {
    return Array.isArray(value)
      ? value
          .map((item) => this.safeText(item, 60))
          .filter(Boolean)
          .join(', ')
      : '';
  }
}

