import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const PRODUCT_TYPES = [
  'Component',
  'Module',
  'Assembly',
  'Device',
  'Equipment',
  'Accessory',
  'Project',
  'Kit',
  'Software',
  'Service',
] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const PRODUCT_SOURCES = [
  'COMPANY_MANUFACTURED',
  'IN_HOUSE_ASSEMBLED',
  'IMPORTED',
  'AUTHORIZED_BRAND',
  'SERVICE',
] as const;
export type ProductSource = (typeof PRODUCT_SOURCES)[number];

export class CreateProductDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  sku!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  nameNe?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  descriptionNe?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(100)
  category!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoryNe?: string;

  @IsOptional()
  @IsIn(PRODUCT_SOURCES)
  productSource?: ProductSource;

  @IsOptional()
  @IsIn(PRODUCT_TYPES)
  productType?: ProductType;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  brand?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  manufacturer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  model?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  mpn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  origin?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  imageSourceName?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  imageSourceUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageAttribution?: string;

  @IsOptional()
  @IsObject()
  specifications?: Record<string, unknown>;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costPrice?: number;

  @IsOptional()
  @IsString()
  @IsIn(['NPR', 'USD', 'EUR', 'INR'])
  currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(600)
  warrantyMonths?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  reorderLevel?: number;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  sku?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(180)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  nameNe?: string;

  @IsOptional()
  @IsString()
  @MaxLength(180)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  descriptionNe?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  categoryNe?: string;

  @IsOptional()
  @IsIn(PRODUCT_SOURCES)
  productSource?: ProductSource;

  @IsOptional()
  @IsIn(PRODUCT_TYPES)
  productType?: ProductType;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  brand?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  manufacturer?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  model?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  mpn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  origin?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  imageSourceName?: string;

  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2000)
  imageSourceUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageAttribution?: string;

  @IsOptional()
  @IsObject()
  specifications?: Record<string, unknown>;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  costPrice?: number;

  @IsOptional()
  @IsString()
  @IsIn(['NPR', 'USD', 'EUR', 'INR'])
  currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(600)
  warrantyMonths?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100000000)
  reorderLevel?: number;
}

export class SetProductActiveDto {
  @IsBoolean()
  isActive!: boolean;
}

export class ProductListQueryDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  specKey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  specValue?: string;

  @IsOptional()
  @IsIn(['recent', 'name_asc', 'name_desc'])
  sort?: 'recent' | 'name_asc' | 'name_desc';

  @IsOptional()
  @IsIn(['en', 'ne'])
  lang?: 'en' | 'ne';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 25;
}
