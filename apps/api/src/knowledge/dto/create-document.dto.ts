import {
  IsBoolean,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  KNOWLEDGE_LANGUAGES,
  KNOWLEDGE_SOURCE_TYPES,
  KNOWLEDGE_SCOPES,
  type KnowledgeLanguage,
  type KnowledgeScope,
  type KnowledgeSourceType,
} from '../knowledge.types';

export class CreateKnowledgeDocumentDto {
  @IsString()
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsEnum(KNOWLEDGE_SOURCE_TYPES)
  sourceType!: KnowledgeSourceType;

  @IsEnum(KNOWLEDGE_LANGUAGES)
  language!: KnowledgeLanguage;

  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  fileId?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @IsEnum(KNOWLEDGE_SCOPES)
  scope?: KnowledgeScope;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  branchId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  departmentId?: string;
}
