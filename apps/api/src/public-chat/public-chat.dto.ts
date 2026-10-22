import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { KNOWLEDGE_LANGUAGES } from '../knowledge/knowledge.types';

export class PublicChatRequestDto {
  @IsString()
  @MinLength(1)
  @MaxLength(4_000)
  message!: string;

  @IsIn(KNOWLEDGE_LANGUAGES)
  language!: (typeof KNOWLEDGE_LANGUAGES)[number];

  @IsOptional()
  @IsUUID()
  conversationId?: string;
}

export class PublicChatFeedbackDto {
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(200, { each: true })
  @Matches(/^(?:knowledge|website):[A-Za-z0-9._:-]+$/, { each: true })
  sourceIds!: string[];

  @IsBoolean()
  helpful!: boolean;
}
