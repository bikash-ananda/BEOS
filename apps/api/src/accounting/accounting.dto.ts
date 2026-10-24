import { Type } from 'class-transformer';
import {
  IsDateString,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  ArrayMaxSize,
  ArrayMinSize,
  ValidateNested,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const MONEY_MAX = 999_999_999_999;

export class CreateAccountRecordDto {
  @IsString() @MinLength(2) @MaxLength(32) code!: string;
  @IsString() @MinLength(2) @MaxLength(160) name!: string;
  @IsString()
  @IsIn(['Asset', 'Liability', 'Equity', 'Revenue', 'Expense'])
  type!: string;
  @IsString() @MaxLength(64) branchId!: string;
  @IsOptional() @IsString() @MaxLength(500) description?: string;
}

export class CreateInvoiceRecordDto {
  @IsString() @MinLength(2) @MaxLength(48) invoiceNo!: string;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MONEY_MAX)
  amount!: number;
  @IsDateString() issueDate!: string;
  @IsDateString() dueDate!: string;
  @IsOptional() @IsString() @MaxLength(1200) description?: string;
  @IsString() @MaxLength(64) accountId!: string;
  @IsString() @MaxLength(64) branchId!: string;
  @IsOptional() @IsString() @MaxLength(64) customerId?: string;
}

export class CreateExpenseRecordDto {
  @IsString() @MinLength(2) @MaxLength(48) expenseNo!: string;
  @IsString() @MinLength(2) @MaxLength(1200) description!: string;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MONEY_MAX)
  amount!: number;
  @IsString() @MinLength(2) @MaxLength(80) category!: string;
  @IsString() @MaxLength(64) branchId!: string;
}

export class CreatePaymentRecordDto {
  @IsString() @MaxLength(64) invoiceId!: string;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(MONEY_MAX)
  amount!: number;
  @IsDateString() paymentDate!: string;
  @IsString() @IsIn(['Cash', 'Check', 'Bank', 'Online']) paymentMethod!:
    'Cash' | 'Check' | 'Bank' | 'Online';
  @IsOptional() @IsString() @MaxLength(120) referenceNo?: string;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string;
}

export class InvoiceStatusDto {
  @IsString() @IsIn(['Issued', 'Cancelled']) status!: 'Issued' | 'Cancelled';
}

export class ExpenseDecisionDto {
  @IsString() @IsIn(['Approved', 'Rejected', 'Paid']) status!:
    'Approved' | 'Rejected' | 'Paid';
}

export class JournalLineDto {
  @IsString() @MaxLength(64) accountId!: string;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MONEY_MAX)
  debit!: number;
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MONEY_MAX)
  credit!: number;
}

export class CreateJournalEntryDto {
  @IsDateString() entryDate!: string;
  @IsString() @MinLength(3) @MaxLength(1200) description!: string;
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => JournalLineDto)
  lines!: JournalLineDto[];
  @IsString() @MaxLength(64) branchId!: string;
}
