import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class MasterPartCandidateListQueryDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsIn(['PENDING', 'VERIFIED', 'REJECTED', 'LINKED'])
  status?: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'LINKED';

  @IsOptional()
  @IsString()
  @MaxLength(80)
  manufacturer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  provider?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 20;
}

export class UpsertMasterPartCandidateDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  manufacturer!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  brand?: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  mpn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  model?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  category!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  productType?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  imageSourceName?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  imageSourceUrl?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  datasheetUrl?: string;

  @IsOptional()
  @IsObject()
  specifications?: Record<string, unknown>;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  sourceProvider!: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  sourceRecordId?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  sourceUrl?: string;

  @IsOptional()
  @IsIn(['UNKNOWN', 'REVIEW_REQUIRED', 'LINK_ONLY', 'APPROVED', 'RESTRICTED'])
  licenceStatus?: 'UNKNOWN' | 'REVIEW_REQUIRED' | 'LINK_ONLY' | 'APPROVED' | 'RESTRICTED';
}

export class ReviewMasterPartCandidateDto {
  @IsIn(['VERIFIED', 'REJECTED'])
  status!: 'VERIFIED' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNotes?: string;
}

export class LinkMasterPartCandidateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  productId!: string;
}
