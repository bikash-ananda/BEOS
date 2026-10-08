import type {
  KnowledgeLanguage,
  KnowledgeSourceType,
} from '../knowledge.types';

export interface KnowledgeDocument {
  id: string;
  title: string;
  description?: string;
  sourceType: KnowledgeSourceType;
  language: KnowledgeLanguage;
  content: string;
  metadata?: Record<string, unknown>;
  isPublic: boolean;
}

export interface KnowledgeChunk {
  id: string;
  documentId: string;
  content: string;
  chunkIndex: number;
  language: KnowledgeLanguage;
  embedding?: number[];
  metadata?: Record<string, unknown>;
}

export interface RagSearchResult {
  chunkId: string;
  documentId: string;
  content: string;
  score: number;
  metadata?: Record<string, unknown>;
}

export interface RagSearchRequest {
  query: string;
  language?: KnowledgeLanguage;
  limit?: number;
  publicOnly?: boolean;
}

export interface RagAnswerContext {
  query: string;
  language: KnowledgeLanguage;
  results: RagSearchResult[];
}
