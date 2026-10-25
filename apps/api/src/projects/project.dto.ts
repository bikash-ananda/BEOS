import {
  ProjectApprovalStatus,
  ProjectCostCategory,
  ProjectMemberRole,
  ProjectMilestoneStatus,
  ProjectPriority,
  ProjectRevenueStatus,
  ProjectStatus,
  ProjectType,
} from '@prisma/client';
import { Type } from 'class-transformer';
import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const MONEY_MAX = 999_999_999_999;

export class CreateProjectDto {
  @IsString() @MinLength(3) @MaxLength(200) name!: string;
  @IsEnum(ProjectType) type!: ProjectType;
  @IsOptional() @IsEnum(ProjectPriority) priority?: ProjectPriority;
  @IsOptional() @IsString() @MaxLength(4000) description?: string;
  @IsOptional() @IsString() @MaxLength(300) location?: string;
  @IsOptional()
  @Transform(({ value }) =>
    value == null || value === '' ? null : Number(value),
  )
  @IsNumber()
  @Min(-90)
  @Max(90)
  siteLatitude?: number | null;
  @IsOptional()
  @Transform(({ value }) =>
    value == null || value === '' ? null : Number(value),
  )
  @IsNumber()
  @Min(-180)
  @Max(180)
  siteLongitude?: number | null;
  @IsOptional() @IsString() @MaxLength(64) customerId?: string;
  @IsOptional() @IsString() @MaxLength(160) clientContactName?: string;
  @IsOptional() @IsString() @MaxLength(40) clientContactPhone?: string;
  @IsOptional() @IsEmail() @MaxLength(254) clientContactEmail?: string;
  @IsString() @MaxLength(64) managerId!: string;
  @IsOptional() @IsString() @MaxLength(64) branchId?: string;
  @IsOptional() @IsString() @MaxLength(64) departmentId?: string;
  @IsOptional() @IsDateString() plannedStart?: string;
  @IsOptional() @IsDateString() plannedEnd?: string;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MONEY_MAX)
  contractValue?: number;
}

export class UpdateProjectDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(200) name?: string;
  @IsOptional() @IsEnum(ProjectType) type?: ProjectType;
  @IsOptional() @IsEnum(ProjectPriority) priority?: ProjectPriority;
  @IsOptional() @IsString() @MaxLength(4000) description?: string;
  @IsOptional() @IsString() @MaxLength(300) location?: string;
  @IsOptional()
  @Transform(({ value }) =>
    value == null || value === '' ? null : Number(value),
  )
  @IsNumber()
  @Min(-90)
  @Max(90)
  siteLatitude?: number | null;
  @IsOptional()
  @Transform(({ value }) =>
    value == null || value === '' ? null : Number(value),
  )
  @IsNumber()
  @Min(-180)
  @Max(180)
  siteLongitude?: number | null;
  @IsOptional() @IsString() @MaxLength(64) customerId?: string;
  @IsOptional() @IsString() @MaxLength(160) clientContactName?: string;
  @IsOptional() @IsString() @MaxLength(40) clientContactPhone?: string;
  @IsOptional() @IsEmail() @MaxLength(254) clientContactEmail?: string;
  @IsOptional() @IsString() @MaxLength(64) managerId?: string;
  @IsOptional() @IsString() @MaxLength(64) branchId?: string;
  @IsOptional() @IsString() @MaxLength(64) departmentId?: string;
  @IsOptional() @IsDateString() plannedStart?: string;
  @IsOptional() @IsDateString() plannedEnd?: string;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MONEY_MAX)
  contractValue?: number;
}

export class ProjectStatusDto {
  @IsEnum(ProjectStatus) status!: ProjectStatus;
}

export class ProjectListQueryDto {
  @IsOptional() @IsString() @MaxLength(120) search?: string;
  @IsOptional() @IsEnum(ProjectStatus) status?: ProjectStatus;
  @IsOptional() @IsEnum(ProjectType) type?: ProjectType;
  @IsOptional() @IsString() @MaxLength(64) managerId?: string;
  @IsOptional() @IsString() @MaxLength(64) customerId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 25;
}

export class AddMemberDto {
  @IsString() @MaxLength(64) userId!: string;
  @IsOptional() @IsEnum(ProjectMemberRole) role?: ProjectMemberRole;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  allocationPercent?: number;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1_000_000)
  hourlyCost?: number;
}

export class CreateMilestoneDto {
  @IsString() @MinLength(2) @MaxLength(200) name!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsDateString() dueDate?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) weight?: number;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10_000)
  sortOrder?: number;
}

export class UpdateMilestoneDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(200) name?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsDateString() dueDate?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) weight?: number;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(10_000)
  sortOrder?: number;
  @IsOptional() @IsEnum(ProjectMilestoneStatus) status?: ProjectMilestoneStatus;
}

export class CreateBudgetLineDto {
  @IsEnum(ProjectCostCategory) category!: ProjectCostCategory;
  @IsString() @MinLength(2) @MaxLength(300) description!: string;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MONEY_MAX)
  plannedAmount!: number;
}

export class UpdateBudgetLineDto {
  @IsOptional() @IsEnum(ProjectCostCategory) category?: ProjectCostCategory;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(300) description?: string;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MONEY_MAX)
  plannedAmount?: number;
}

export class CreateExpenseDto {
  @IsEnum(ProjectCostCategory) category!: ProjectCostCategory;
  @IsString() @MinLength(2) @MaxLength(300) description!: string;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MONEY_MAX)
  amount!: number;
  @IsDateString() incurredOn!: string;
  @IsOptional() @IsString() @MaxLength(160) vendor?: string;
  @IsOptional() @IsString() @MaxLength(120) reference?: string;
  @IsOptional() @IsString() @MaxLength(64) budgetLineId?: string;
}

export class UpdateExpenseDto {
  @IsOptional() @IsEnum(ProjectCostCategory) category?: ProjectCostCategory;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(300) description?: string;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MONEY_MAX)
  amount?: number;
  @IsOptional() @IsDateString() incurredOn?: string;
  @IsOptional() @IsString() @MaxLength(160) vendor?: string;
  @IsOptional() @IsString() @MaxLength(120) reference?: string;
  @IsOptional() @IsString() @MaxLength(64) budgetLineId?: string;
}

export class CreateExpenseAdjustmentDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(-MONEY_MAX)
  @Max(MONEY_MAX)
  amount!: number;
  @IsString() @MinLength(3) @MaxLength(500) reason!: string;
}

export class ExpenseDecisionDto {
  @IsIn(['APPROVE', 'REJECT']) decision!: 'APPROVE' | 'REJECT';
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}

export class ExpenseListQueryDto {
  @IsOptional() @IsEnum(ProjectApprovalStatus) status?: ProjectApprovalStatus;
  @IsOptional() @IsEnum(ProjectCostCategory) category?: ProjectCostCategory;
}

export class CreateRevenueDto {
  @IsString() @MinLength(2) @MaxLength(300) description!: string;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MONEY_MAX)
  amount!: number;
  @IsOptional() @IsEnum(ProjectRevenueStatus) status?: ProjectRevenueStatus;
  @IsOptional() @IsDateString() dueOn?: string;
  @IsOptional() @IsDateString() invoicedOn?: string;
  @IsOptional() @IsDateString() receivedOn?: string;
  @IsOptional() @IsString() @MaxLength(120) reference?: string;
}

export class UpdateRevenueDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(300) description?: string;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MONEY_MAX)
  amount?: number;
  @IsOptional() @IsEnum(ProjectRevenueStatus) status?: ProjectRevenueStatus;
  @IsOptional() @IsDateString() dueOn?: string;
  @IsOptional() @IsDateString() invoicedOn?: string;
  @IsOptional() @IsDateString() receivedOn?: string;
  @IsOptional() @IsString() @MaxLength(120) reference?: string;
}
