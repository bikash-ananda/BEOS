import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export enum ProductDocumentTypeDto {
  DATASHEET = 'DATASHEET',
  USER_MANUAL = 'USER_MANUAL',
  PINOUT = 'PINOUT',
  WIRING_DIAGRAM = 'WIRING_DIAGRAM',
  FIRMWARE = 'FIRMWARE',
  LIBRARY = 'LIBRARY',
  SAMPLE_CODE = 'SAMPLE_CODE',
  OTHER = 'OTHER',
}

export enum ProductDocumentLocaleDto {
  EN = 'EN',
  NE = 'NE',
  BILINGUAL = 'BILINGUAL',
}

export class AttachProductDocumentDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  fileId!: string;

  @IsEnum(ProductDocumentTypeDto)
  documentType!: ProductDocumentTypeDto;

  @IsString()
  @MinLength(1)
  @MaxLength(180)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  titleNe?: string;

  @IsOptional()
  @IsEnum(ProductDocumentLocaleDto)
  locale?: ProductDocumentLocaleDto;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdateProductDocumentDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(180)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  titleNe?: string;

  @IsOptional()
  @IsEnum(ProductDocumentLocaleDto)
  locale?: ProductDocumentLocaleDto;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
