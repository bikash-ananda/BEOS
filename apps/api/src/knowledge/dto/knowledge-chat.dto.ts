import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import {
  KNOWLEDGE_LANGUAGES,
  type KnowledgeLanguage,
} from "../knowledge.types";

export class KnowledgeChatDto {
  @IsString()
  @MaxLength(10000)
  message!: string;

  @IsOptional()
  @IsEnum(KNOWLEDGE_LANGUAGES)
  language?: KnowledgeLanguage;

  @IsOptional()
  @IsString()
  conversationId?: string;
}
