import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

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
  @IsString()
  @MaxLength(120)
  cursor?: string;
}

export class LinkMasterPartCandidateDto {
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  productId!: string;
}
