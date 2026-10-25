import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';

const internalImagePath =
  /^(?:\/(?:mitra|site)\/[A-Za-z0-9/_\-.]+|\/api\/v1\/website\/media\/[a-z0-9]+)$/;

class WebsiteTeamMemberDto {
  @IsString() @MaxLength(80) id!: string;
  @IsString() @MaxLength(120) name!: string;
  @IsString() @MaxLength(120) position!: string;
  @IsString() @MaxLength(120) department!: string;
  @IsString() @MaxLength(240) specialization!: string;
  @IsString() @MaxLength(1200) description!: string;
  @IsOptional() @IsString() @Matches(internalImagePath) image?: string;
  @IsOptional()
  @IsString()
  @Matches(/^(100|[0-9]{1,2})%\s(100|[0-9]{1,2})%$/)
  imagePosition?: string;
  @IsBoolean() published!: boolean;
}

class WebsiteProjectDto {
  @IsString() @MaxLength(80) id!: string;
  @IsString() @MaxLength(160) title!: string;
  @IsString() @MaxLength(180) category!: string;
  @IsOptional() @IsString() @MaxLength(180) client?: string;
  @IsString() @MaxLength(1600) description!: string;
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  technologies!: string[];
  @IsIn(['Running', 'Upcoming', 'Completed']) status!: string;
  @IsOptional() @IsString() @Matches(internalImagePath) image?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @Matches(internalImagePath, { each: true })
  images?: string[];
  @IsOptional()
  @IsString()
  @Matches(/^(100|[0-9]{1,2})%\s(100|[0-9]{1,2})%$/)
  imagePosition?: string;
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  linkUrl?: string;
  @IsBoolean() published!: boolean;
}

class WebsiteLandingDto {
  @IsOptional() @IsString() @MaxLength(120) heroEyebrow?: string;
  @IsOptional() @IsString() @MaxLength(180) heroTitle?: string;
  @IsOptional() @IsString() @MaxLength(1200) heroDescription?: string;
  @IsOptional() @IsString() @MaxLength(80) heroPrimary?: string;
  @IsOptional() @IsString() @MaxLength(80) heroSecondary?: string;
  @IsOptional() @IsString() @Matches(internalImagePath) heroImage?: string;
  @IsOptional() @IsString() @Matches(internalImagePath) logoImage?: string;
  @IsOptional() @IsString() @MaxLength(180) aboutTitle?: string;
  @IsOptional() @IsString() @MaxLength(2000) aboutDescription?: string;
  @IsOptional() @IsString() @MaxLength(1200) mission?: string;
  @IsOptional() @IsString() @MaxLength(1200) vision?: string;
  @IsOptional() @IsString() @MaxLength(180) servicesTitle?: string;
  @IsOptional() @IsString() @MaxLength(1200) servicesLead?: string;
  @IsOptional() @IsString() @MaxLength(180) whyTitle?: string;
  @IsOptional() @IsString() @MaxLength(180) processTitle?: string;
  @IsOptional() @IsString() @MaxLength(180) locationTitle?: string;
  @IsOptional() @IsString() @MaxLength(1200) locationText?: string;
  @IsOptional() @IsString() @MaxLength(180) ctaTitle?: string;
  @IsOptional() @IsString() @MaxLength(1200) ctaText?: string;
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => WebsiteTextItemDto)
  pillars?: WebsiteTextItemDto[];
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => WebsiteTextItemDto)
  why?: WebsiteTextItemDto[];
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @ValidateNested({ each: true })
  @Type(() => WebsiteTextItemDto)
  process?: WebsiteTextItemDto[];
}

class WebsiteTextItemDto {
  @IsString() @MaxLength(180) title!: string;
  @IsString() @MaxLength(1200) text!: string;
}

export class UpdateWebsiteContentDto {
  @IsArray()
  @ArrayMaxSize(60)
  @ValidateNested({ each: true })
  @Type(() => WebsiteTeamMemberDto)
  teamMembers!: WebsiteTeamMemberDto[];

  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => WebsiteProjectDto)
  projects!: WebsiteProjectDto[];

  @ValidateNested()
  @Type(() => WebsiteLandingDto)
  landing!: WebsiteLandingDto;
}
