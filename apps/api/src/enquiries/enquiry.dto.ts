import { EnquiryStatus } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const ENQUIRY_LANGS = [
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

export class CreateEnquiryDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsOptional() @IsString() @MaxLength(160) company?: string;
  @IsString() @MinLength(2) @MaxLength(100) country!: string;
  @IsString() @MinLength(1) @MaxLength(80) need!: string;
  @IsString() @MinLength(20) @MaxLength(4000) message!: string;
  @IsOptional() @IsIn(ENQUIRY_LANGS) lang?: (typeof ENQUIRY_LANGS)[number];
  /** Honeypot: real visitors never fill this in. */
  @IsOptional() @IsString() @MaxLength(200) website?: string;
}

export class EnquiryListQueryDto {
  @IsOptional() @IsEnum(EnquiryStatus) status?: EnquiryStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25;
}

export class UpdateEnquiryStatusDto {
  @IsEnum(EnquiryStatus) status!: EnquiryStatus;
}
