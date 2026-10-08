import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import {
  KNOWLEDGE_LANGUAGES,
  type KnowledgeLanguage,
} from '../knowledge.types';

export class SearchKnowledgeDto {
  @IsString()
  query!: string;

  @IsOptional()
  @IsEnum(KNOWLEDGE_LANGUAGES)
  language?: KnowledgeLanguage;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  limit?: number;

  @IsOptional()
  @IsBoolean()
  publicOnly?: boolean;
}
