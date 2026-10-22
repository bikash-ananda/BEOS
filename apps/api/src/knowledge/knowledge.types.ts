export const KNOWLEDGE_SOURCE_TYPES = [
  'company',
  'project',
  'product',
  'faq',
  'technical',
  'manual',
  'datasheet',
  'website',
  'uploaded_document',
] as const;

export type KnowledgeSourceType = (typeof KNOWLEDGE_SOURCE_TYPES)[number];

export const KNOWLEDGE_LANGUAGES = [
  'en',
  'ne',
  'zh',
  'ja',
  'ko',
  'ru',
  'de',
  'fr',
  'es',
  'it',
  'pt',
  'ar',
  'hi',
] as const;

export type KnowledgeLanguage = (typeof KNOWLEDGE_LANGUAGES)[number];

export const KNOWLEDGE_SCOPES = ['company', 'branch', 'department'] as const;

export type KnowledgeScope = (typeof KNOWLEDGE_SCOPES)[number];

export interface KnowledgeDocument {
  id: string;
  title: string;
  description?: string | null;
  sourceType: KnowledgeSourceType;
  language: KnowledgeLanguage;
  content: string;
  fileId?: string | null;
  metadata?: Record<string, unknown> | null;
  isPublic: boolean;
  isActive: boolean;
  scope: KnowledgeScope;
  branchId?: string | null;
  departmentId?: string | null;
  createdById?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface KnowledgeChunk {
  id: string;
  documentId: string;
  content: string;
  chunkIndex: number;
  language: KnowledgeLanguage;
  metadata?: Record<string, unknown> | null;
}

export interface RagSearchResult {
  chunkId: string;
  documentId: string;
  content: string;
  score: number;
  title?: string;
  sourceType?: KnowledgeSourceType;
  language?: KnowledgeLanguage;
  metadata?: Record<string, unknown> | null;
}

export interface RagSearchRequest {
  query: string;
  language?: KnowledgeLanguage;
  limit?: number;
  publicOnly?: boolean;
  canReadAll?: boolean;
  branchId?: string;
  departmentId?: string;
}

export interface RagAnswerContext {
  query: string;
  language: KnowledgeLanguage;
  results: RagSearchResult[];
}
