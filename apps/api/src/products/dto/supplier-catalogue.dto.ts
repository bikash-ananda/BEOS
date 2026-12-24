import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const SUPPLIER_PROVIDERS = ['mouser', 'digikey', 'lcsc'] as const;
export type SupplierProvider = (typeof SUPPLIER_PROVIDERS)[number];

export class SupplierCatalogueQueryDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  mpn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  manufacturer?: string;

  @IsOptional()
  @IsIn(SUPPLIER_PROVIDERS)
  provider?: SupplierProvider;
}
