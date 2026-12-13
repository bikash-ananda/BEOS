import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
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
  ValidateNested,
} from 'class-validator';
import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Prisma, QuotationStatus } from '@prisma/client';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { AuditModule } from '../audit/audit.module';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';
import { PERMISSION_KEYS } from '../rbac/permissions';

class QuotationItemDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  productId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  sku?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(500)
  description!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  quantity!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  discountPercent?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  taxPercent?: number;
}

class CreateQuotationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  customerId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  enquiryId?: string;

  @IsOptional()
  @IsIn(['NPR', 'USD', 'EUR', 'INR'])
  currency = 'NPR';

  @IsOptional()
  @IsDateString()
  validUntil?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  terms?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  notes?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  items!: QuotationItemDto[];
}

class UpdateQuotationDto {
  @IsOptional()
  @IsDateString()
  validUntil?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  terms?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  notes?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  items?: QuotationItemDto[];
}

class QuotationListQueryDto {
  @IsOptional()
  @IsEnum(QuotationStatus)
  status?: QuotationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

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

function calculateLine(i: {
  quantity: number;
  unitPrice: Prisma.Decimal;
  discountPercent: Prisma.Decimal;
  taxPercent: Prisma.Decimal;
}) {
  const lineSubtotal = i.unitPrice.mul(i.quantity).toDecimalPlaces(2);
  const discountAmount = lineSubtotal
    .mul(i.discountPercent)
    .div(100)
    .toDecimalPlaces(2);
  const taxable = lineSubtotal.sub(discountAmount);
  const taxAmount = taxable.mul(i.taxPercent).div(100).toDecimalPlaces(2);
  return {
    lineSubtotal,
    discountAmount,
    taxAmount,
    lineTotal: taxable.add(taxAmount).toDecimalPlaces(2),
  };
}

const include = {
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      city: true,
      country: true,
    },
  },
  enquiry: {
    select: {
      id: true,
      name: true,
      email: true,
      company: true,
      need: true,
    },
  },
  createdBy: { select: { id: true, fullName: true, email: true } },
  approvedBy: { select: { id: true, fullName: true, email: true } },
  items: true,
} satisfies Prisma.QuotationInclude;

type Tx = Prisma.TransactionClient;

@Injectable()
class QuotationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(q: QuotationListQueryDto) {
    const search = q.search?.trim();
    const where: Prisma.QuotationWhereInput = {
      ...(q.status ? { status: q.status } : {}),
      ...(search
        ? {
            OR: [
              { quoteNo: { contains: search, mode: 'insensitive' } },
              { customer: { name: { contains: search, mode: 'insensitive' } } },
              {
                customer: {
                  email: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.quotation.findMany({
        where,
        include,
        orderBy: { createdAt: 'desc' },
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      this.prisma.quotation.count({ where }),
    ]);
    return { items, total, page: q.page, limit: q.limit };
  }

  async get(id: string) {
    const quotation = await this.prisma.quotation.findUnique({
      where: { id },
      include,
    });
    if (!quotation) throw new NotFoundException('Quotation not found');
    return quotation;
  }

  async create(u: AuthenticatedUser, d: CreateQuotationDto, ip?: string) {
    const currency = d.currency ?? 'NPR';
    try {
      return await this.prisma.$transaction(async (tx) => {
        const customer = await tx.customer.findUnique({
          where: { id: d.customerId },
          select: { id: true, status: true },
        });
        if (!customer || customer.status !== 'Active') {
          throw new BadRequestException('Select an active customer');
        }
        if (
          d.enquiryId &&
          !(await tx.publicEnquiry.findUnique({
            where: { id: d.enquiryId },
            select: { id: true },
          }))
        ) {
          throw new BadRequestException('Enquiry not found');
        }

        const rows = await this.prepare(tx, d.items, currency);
        const totals = rows.reduce(
          (total, row) => ({
            subtotal: total.subtotal.add(row.line.lineSubtotal),
            discountTotal: total.discountTotal.add(row.line.discountAmount),
            taxTotal: total.taxTotal.add(row.line.taxAmount),
            total: total.total.add(row.line.lineTotal),
          }),
          {
            subtotal: new Prisma.Decimal(0),
            discountTotal: new Prisma.Decimal(0),
            taxTotal: new Prisma.Decimal(0),
            total: new Prisma.Decimal(0),
          },
        );
        const seq = await tx.$queryRaw<
          Array<{ sequence: bigint }>
        >`SELECT nextval('quotation_number_seq') AS sequence`;
        const quoteNo =
          'BEOS-Q-' +
          new Date().getFullYear() +
          '-' +
          String(seq[0].sequence).padStart(6, '0');
        const quotation = await tx.quotation.create({
          data: {
            quoteNo,
            customerId: d.customerId,
            enquiryId: d.enquiryId,
            createdById: u.id,
            currency,
            validUntil: d.validUntil ? new Date(d.validUntil) : null,
            terms: d.terms?.trim() || null,
            notes: d.notes?.trim() || null,
            ...totals,
            items: { create: rows.map((row) => row.data) },
          },
          include,
        });
        await this.audit.record(
          {
            action: 'quotation.created',
            entityType: 'Quotation',
            entityId: quotation.id,
            userId: u.id,
            ipAddress: ip,
            metadata: {
              quoteNo,
              customerId: d.customerId,
              itemCount: rows.length,
              currency,
              total: totals.total.toString(),
            },
          },
          tx,
        );
        return quotation;
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Quotation number collision; retry');
      }
      throw error;
    }
  }

  async update(
    u: AuthenticatedUser,
    id: string,
    d: UpdateQuotationDto,
    ip?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const old = await tx.quotation.findUnique({
        where: { id },
        select: { id: true, status: true, currency: true },
      });
      if (!old) throw new NotFoundException('Quotation not found');
      if (old.status !== 'DRAFT') {
        throw new ConflictException('Only draft quotations can be edited');
      }

      let totals:
        | {
            subtotal: Prisma.Decimal;
            discountTotal: Prisma.Decimal;
            taxTotal: Prisma.Decimal;
            total: Prisma.Decimal;
          }
        | undefined;
      if (d.items) {
        const rows = await this.prepare(tx, d.items, old.currency);
        totals = rows.reduce(
          (total, row) => ({
            subtotal: total.subtotal.add(row.line.lineSubtotal),
            discountTotal: total.discountTotal.add(row.line.discountAmount),
            taxTotal: total.taxTotal.add(row.line.taxAmount),
            total: total.total.add(row.line.lineTotal),
          }),
          {
            subtotal: new Prisma.Decimal(0),
            discountTotal: new Prisma.Decimal(0),
            taxTotal: new Prisma.Decimal(0),
            total: new Prisma.Decimal(0),
          },
        );
        await tx.quotationItem.deleteMany({ where: { quotationId: id } });
        await tx.quotationItem.createMany({
          data: rows.map((row) => ({ ...row.data, quotationId: id })),
        });
      }
      const quotation = await tx.quotation.update({
        where: { id },
        data: {
          ...(d.validUntil !== undefined
            ? { validUntil: d.validUntil ? new Date(d.validUntil) : null }
            : {}),
          ...(d.terms !== undefined ? { terms: d.terms?.trim() || null } : {}),
          ...(d.notes !== undefined ? { notes: d.notes?.trim() || null } : {}),
          ...(totals ?? {}),
        },
        include,
      });
      await this.audit.record(
        {
          action: 'quotation.updated',
          entityType: 'Quotation',
          entityId: id,
          userId: u.id,
          ipAddress: ip,
          metadata: { fields: Object.keys(d) },
        },
        tx,
      );
      return quotation;
    });
  }

  submit(u: AuthenticatedUser, id: string, ip?: string) {
    return this.move(
      u,
      id,
      'DRAFT',
      'PENDING_APPROVAL',
      { submittedAt: new Date() },
      'quotation.submitted',
      ip,
    );
  }

  approve(u: AuthenticatedUser, id: string, ip?: string) {
    return this.move(
      u,
      id,
      'PENDING_APPROVAL',
      'APPROVED',
      {
        approvedAt: new Date(),
        approvedBy: { connect: { id: u.id } },
      },
      'quotation.approved',
      ip,
    );
  }

  reject(u: AuthenticatedUser, id: string, ip?: string) {
    return this.move(
      u,
      id,
      'PENDING_APPROVAL',
      'REJECTED',
      {},
      'quotation.rejected',
      ip,
    );
  }

  markSent(u: AuthenticatedUser, id: string, ip?: string) {
    return this.move(
      u,
      id,
      'APPROVED',
      'SENT',
      { sentAt: new Date() },
      'quotation.marked_sent',
      ip,
    );
  }

  accept(u: AuthenticatedUser, id: string, ip?: string) {
    return this.move(
      u,
      id,
      'SENT',
      'ACCEPTED',
      { acceptedAt: new Date() },
      'quotation.accepted',
      ip,
    );
  }

  decline(u: AuthenticatedUser, id: string, ip?: string) {
    return this.move(u, id, 'SENT', 'REJECTED', {}, 'quotation.declined', ip);
  }

  private async move(
    u: AuthenticatedUser,
    id: string,
    from: QuotationStatus,
    to: QuotationStatus,
    extra: Prisma.QuotationUpdateInput,
    action: string,
    ip?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const old = await tx.quotation.findUnique({
        where: { id },
        select: { id: true, quoteNo: true, status: true },
      });
      if (!old) throw new NotFoundException('Quotation not found');
      if (old.status !== from) {
        throw new ConflictException(
          'Quotation must be ' +
            from.toLowerCase() +
            ' before it can be ' +
            to.toLowerCase(),
        );
      }
      const quotation = await tx.quotation.update({
        where: { id },
        data: { status: to, ...extra },
        include,
      });
      await this.audit.record(
        {
          action,
          entityType: 'Quotation',
          entityId: id,
          userId: u.id,
          ipAddress: ip,
          metadata: { quoteNo: old.quoteNo, from, to },
        },
        tx,
      );
      return quotation;
    });
  }

  private async prepare(tx: Tx, items: QuotationItemDto[], currency: string) {
    const ids = [
      ...new Set(
        items.flatMap((item) => (item.productId ? [item.productId] : [])),
      ),
    ];
    const products = ids.length
      ? await tx.product.findMany({
          where: { id: { in: ids }, isActive: true },
        })
      : [];
    const byId = new Map(products.map((product) => [product.id, product]));
    return items.map((item) => {
      const product = item.productId ? byId.get(item.productId) : undefined;
      if (item.productId && !product) {
        throw new BadRequestException(
          'One or more selected products are unavailable',
        );
      }
      if (product && product.currency !== currency) {
        throw new BadRequestException(
          'Product ' +
            product.sku +
            ' is priced in ' +
            product.currency +
            '; quotation currency must match',
        );
      }
      if (!product && item.unitPrice === undefined) {
        throw new BadRequestException(
          'A unit price is required for custom lines',
        );
      }

      const unitPrice = new Prisma.Decimal(
        product ? product.unitPrice : item.unitPrice!,
      );
      const discountPercent = new Prisma.Decimal(item.discountPercent ?? 0);
      const taxPercent = new Prisma.Decimal(item.taxPercent ?? 0);
      const line = calculateLine({
        quantity: item.quantity,
        unitPrice,
        discountPercent,
        taxPercent,
      });
      return {
        line,
        data: {
          productId: product?.id,
          sku: product?.sku ?? item.sku?.trim() ?? null,
          description: product?.name ?? item.description.trim(),
          quantity: item.quantity,
          unitPrice,
          discountPercent,
          taxPercent,
          ...line,
        },
      };
    });
  }
}

@Controller('quotations')
@RequirePermissions(PERMISSION_KEYS.quotationsRead)
class QuotationsController {
  constructor(private readonly quotations: QuotationsService) {}

  @Get()
  list(@Query() query: QuotationListQueryDto) {
    return this.quotations.list(query);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.quotations.get(id);
  }

  @Post()
  @RequirePermissions(PERMISSION_KEYS.quotationsWrite)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateQuotationDto,
    @Req() request: Request,
  ) {
    return this.quotations.create(user, input, request.ip);
  }

  @Patch(':id')
  @RequirePermissions(PERMISSION_KEYS.quotationsWrite)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateQuotationDto,
    @Req() request: Request,
  ) {
    return this.quotations.update(user, id, input, request.ip);
  }

  @Post(':id/submit')
  @RequirePermissions(PERMISSION_KEYS.quotationsWrite)
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.quotations.submit(user, id, request.ip);
  }

  @Post(':id/approve')
  @RequirePermissions(PERMISSION_KEYS.quotationsApprove)
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.quotations.approve(user, id, request.ip);
  }

  @Post(':id/reject')
  @RequirePermissions(PERMISSION_KEYS.quotationsApprove)
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.quotations.reject(user, id, request.ip);
  }

  @Post(':id/mark-sent')
  @RequirePermissions(PERMISSION_KEYS.quotationsWrite)
  markSent(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.quotations.markSent(user, id, request.ip);
  }

  @Post(':id/accept')
  @RequirePermissions(PERMISSION_KEYS.quotationsManage)
  accept(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.quotations.accept(user, id, request.ip);
  }

  @Post(':id/decline')
  @RequirePermissions(PERMISSION_KEYS.quotationsManage)
  decline(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Req() request: Request,
  ) {
    return this.quotations.decline(user, id, request.ip);
  }
}

@Module({
  imports: [AuditModule],
  controllers: [QuotationsController],
  providers: [QuotationsService],
  exports: [QuotationsService],
})
export class QuotationsModule {}
