import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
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

export class CreateEmployeeRecordDto {
  @IsString() @MinLength(2) @MaxLength(40) empNo!: string;
  @IsString() @MinLength(1) @MaxLength(80) firstName!: string;
  @IsString() @MinLength(1) @MaxLength(80) lastName!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsOptional() @IsString() @MaxLength(40) phone?: string;
  @IsOptional() @IsDateString() dateOfBirth?: string;
  @IsDateString() joinDate!: string;
  @IsOptional()
  @IsString()
  @IsIn(['Active', 'OnLeave', 'Terminated'])
  status?: string;
  @IsString() @MinLength(2) @MaxLength(120) position!: string;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  salary?: number;
  @IsOptional()
  @IsString()
  @IsIn(['Monthly', 'Hourly', 'Contract'])
  salaryType?: string;
  @IsString() @MaxLength(64) branchId!: string;
  @IsString() @MaxLength(64) departmentId!: string;
}

export class UpdateEmployeeRecordDto {
  @IsOptional() @IsString() @MaxLength(40) phone?: string | null;
  @IsOptional() @IsDateString() dateOfBirth?: string | null;
  @IsOptional()
  @IsString()
  @IsIn(['Active', 'OnLeave', 'Terminated'])
  status?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(120) position?: string;
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999_999)
  salary?: number;
  @IsOptional()
  @IsString()
  @IsIn(['Monthly', 'Hourly', 'Contract'])
  salaryType?: string;
  @IsOptional() @IsString() @MaxLength(64) branchId?: string;
  @IsOptional() @IsString() @MaxLength(64) departmentId?: string;
}

export class CreateLeaveRecordDto {
  @IsString() @MaxLength(64) employeeId!: string;
  @IsString()
  @IsIn(['Annual', 'Sick', 'Personal', 'Unpaid'])
  leaveType!: string;
  @IsDateString() startDate!: string;
  @IsDateString() endDate!: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(366) days!: number;
  @IsOptional() @IsString() @MaxLength(1200) reason?: string;
}

export class LeaveDecisionDto {
  @IsString() @IsIn(['Approved', 'Rejected']) status!: 'Approved' | 'Rejected';
}
