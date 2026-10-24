import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateDailyReportDto {
  @IsDateString() reportDate!: string;
  @Type(() => Number) @IsInt() @Min(0) @Max(100) progressPercent!: number;
  @IsString() @MinLength(2) @MaxLength(4000) workCompleted!: string;
  @IsString() @MaxLength(4000) nextDayPlan!: string;
  @IsOptional()
  @Transform(({ value }) =>
    value == null || value === '' ? null : Number(value),
  )
  @IsInt()
  @Min(0)
  @Max(10000)
  laborCount?: number | null;
  @IsOptional() @IsString() @MaxLength(2000) materialsUsed?: string;
  @IsOptional() @IsString() @MaxLength(2000) blockers?: string;
  @IsOptional() @IsString() @MaxLength(2000) safetyNotes?: string;
  @IsOptional() @IsString() @MaxLength(120) weather?: string;
}

export class UpdateDailyReportDto {
  @IsOptional()
  @Transform(({ value }) =>
    value == null || value === '' ? null : Number(value),
  )
  @IsInt()
  @Min(0)
  @Max(100)
  progressPercent?: number;
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(4000)
  workCompleted?: string;
  @IsOptional() @IsString() @MaxLength(4000) nextDayPlan?: string;
  @IsOptional()
  @Transform(({ value }) =>
    value == null || value === '' ? null : Number(value),
  )
  @IsInt()
  @Min(0)
  @Max(10000)
  laborCount?: number | null;
  @IsOptional() @IsString() @MaxLength(2000) materialsUsed?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) blockers?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) safetyNotes?: string | null;
  @IsOptional() @IsString() @MaxLength(120) weather?: string | null;
}
