/* eslint-disable prettier/prettier */
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  MinLength,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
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
  UseGuards,
  Req,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Throttle, ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { AuditModule } from '../audit/audit.module';
import { AuditService } from '../audit/audit.service';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { PrismaService } from '../prisma/prisma.service';

class CheckoutItemInput {
  @IsString()
  productId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100000)
  quantity!: number;
}

class CheckoutInput {
  @IsString()
  @MaxLength(120)
  name!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(32)
  phone?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(500)
  shippingAddress!: string;

  @IsString()
  @MaxLength(120)
  shippingCity!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  shippingProvince?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  shippingPostalCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  customerNotes?: string;

  @IsOptional()
  @IsIn(['COD', 'BANK_TRANSFER'])
  paymentMethod = 'COD';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  idempotencyKey?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemInput)
  items!: CheckoutItemInput[];
}

class OrderStatusInput {
  @IsIn(['CONFIRMED', 'CANCELLED', 'SHIPPED', 'DELIVERED'])
  status!: 'CONFIRMED' | 'CANCELLED' | 'SHIPPED' | 'DELIVERED';
}

class PaymentConfirmInput {
  @IsString()
  @MaxLength(160)
  providerReference!: string;
}

@Injectable()
class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async checkout(input: CheckoutInput, ip?: string) {
    const email = input.email.trim().toLowerCase();
    const idempotencyKey = input.idempotencyKey?.trim() || undefined;
    if (idempotencyKey) {
      const existing = await this.prisma.order.findUnique({
        where: { idempotencyKey },
        select: { orderNo: true, status: true, paymentStatus: true, totalAmount: true, currency: true },
      });
      if (existing) return existing;
    }

    const orderNo = 'MITRA-' + new Date().getFullYear() + '-' + randomUUID().slice(0, 10).toUpperCase();
    try {
      return await this.prisma.$transaction(async (tx) => {
        const ids = [...new Set(input.items.map((item) => item.productId))];
        if (ids.length !== input.items.length) throw new BadRequestException('Duplicate products must be combined into one cart line');
        const products = await tx.product.findMany({
          where: { id: { in: ids }, isActive: true, isPublished: true },
          select: {
            id: true,
            sku: true,
            name: true,
            unitPrice: true,
            currency: true,
            masterPartCandidates: {
              where: { verificationStatus: 'LINKED' },
              select: { id: true },
              take: 1,
            },
            catalogueSyncJob: {
              select: { action: true, status: true },
            },
          },
        });
        if (products.length !== ids.length) throw new BadRequestException('One or more products are unavailable');
        if (
          products.some(
            (product) =>
              product.masterPartCandidates.length === 0 ||
              product.catalogueSyncJob?.action !== 'PUBLISH' ||
              product.catalogueSyncJob?.status !== 'SYNCED',
          )
        ) {
          throw new BadRequestException(
            'One or more products have not passed catalogue verification and publication',
          );
        }
        if (
          products.some((product) => new Prisma.Decimal(product.unitPrice).lte(0))
        ) {
          throw new BadRequestException(
            'One or more products do not have a valid sale price',
          );
        }
        if (products.some((product) => product.currency !== 'NPR')) {
          throw new BadRequestException('Online checkout currently supports NPR-priced products only');
        }
        const byId = new Map(products.map((product) => [product.id, product]));
        const customer = await tx.customer.upsert({
          where: { email },
          create: {
            name: input.name.trim(),
            email,
            phone: input.phone?.trim() || null,
            address: input.shippingAddress.trim(),
            city: input.shippingCity.trim(),
            country: 'Nepal',
            status: 'Active',
          },
          update: {
            name: input.name.trim(),
            phone: input.phone?.trim() || undefined,
            address: input.shippingAddress.trim(),
            city: input.shippingCity.trim(),
          },
          select: { id: true, status: true },
        });
        if (customer.status !== 'Active') throw new ConflictException('This customer account cannot place orders');

        const orderLines: Array<{ productId: string; sku: string; productName: string; quantity: number; unitPrice: Prisma.Decimal; total: Prisma.Decimal }> = [];
        let subtotal = new Prisma.Decimal(0);
        for (const requested of input.items) {
          const product = byId.get(requested.productId)!;
          const unitPrice = new Prisma.Decimal(product.unitPrice);
          const lineTotal = unitPrice.mul(requested.quantity).toDecimalPlaces(2);
          subtotal = subtotal.add(lineTotal);
          orderLines.push({
            productId: product.id,
            sku: product.sku,
            productName: product.name,
            quantity: requested.quantity,
            unitPrice,
            total: lineTotal,
          });
        }

        const order = await tx.order.create({
          data: {
            orderNo,
            customerId: customer.id,
            idempotencyKey,
            totalAmount: subtotal,
            taxAmount: new Prisma.Decimal(0),
            shippingCost: new Prisma.Decimal(0),
            status: 'PENDING',
            paymentStatus: 'Unpaid',
            shippingName: input.name.trim(),
            shippingPhone: input.phone?.trim() || null,
            shippingAddress: input.shippingAddress.trim(),
            shippingCity: input.shippingCity.trim(),
            shippingProvince: input.shippingProvince?.trim() || null,
            shippingPostalCode: input.shippingPostalCode?.trim() || null,
            customerNotes: input.customerNotes?.trim() || null,
            deliveryMethod: 'STANDARD',
            items: {
              create: orderLines.map((line) => ({
                productId: line.productId,
                sku: line.sku,
                productName: line.productName,
                quantity: line.quantity,
                unitPrice: line.unitPrice,
                total: line.total,
              })),
            },
            payments: {
              create: {
                amount: subtotal,
                method: input.paymentMethod,
                status: 'Pending',
              },
            },
          },
          include: { items: true },
        });

        for (const line of orderLines) {
          let remaining = line.quantity;
          const stocks = await tx.stock.findMany({
            where: { productId: line.productId, warehouse: { isActive: true } },
            orderBy: [{ quantity: 'desc' }, { warehouseId: 'asc' }],
          });
          for (const stock of stocks) {
            if (remaining <= 0) break;
            await tx.$queryRaw`SELECT "id" FROM "Stock" WHERE "id" = ${stock.id} FOR UPDATE`;
            const reservations = await tx.stockReservation.aggregate({
              where: {
                productId: line.productId,
                warehouseId: stock.warehouseId,
                status: 'ACTIVE',
                OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
              },
              _sum: { quantity: true },
            });
            const available = Math.max(0, stock.quantity - (reservations._sum.quantity ?? 0));
            const allocated = Math.min(remaining, available);
            if (allocated > 0) {
              await tx.stockReservation.create({
                data: {
                  reference: 'ORD-' + order.orderNo + '-' + line.productId + '-' + stock.warehouseId,
                  productId: line.productId,
                  warehouseId: stock.warehouseId,
                  quantity: allocated,
                  orderId: order.id,
                  expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                },
              });
              remaining -= allocated;
            }
          }
          if (remaining > 0) {
            throw new ConflictException('Insufficient stock for ' + line.sku + '. Please reduce quantity or contact sales.');
          }
        }

        await this.audit.record({
          action: 'commerce.order.created',
          entityType: 'Order',
          entityId: order.id,
          ipAddress: ip,
          metadata: { orderNo, itemCount: orderLines.length, total: subtotal.toString(), paymentMethod: input.paymentMethod },
        }, tx);
        return {
          orderNo: order.orderNo,
          status: order.status,
          paymentStatus: order.paymentStatus,
          currency: 'NPR',
          subtotal: subtotal.toFixed(2),
          tax: '0.00',
          shipping: '0.00',
          total: subtotal.toFixed(2),
          paymentMethod: input.paymentMethod,
          items: order.items.map((item) => ({ sku: item.sku, name: item.productName, quantity: item.quantity, total: item.total.toString() })),
        };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002' && idempotencyKey) {
        const existing = await this.prisma.order.findUnique({ where: { idempotencyKey }, select: { orderNo: true, status: true, paymentStatus: true, totalAmount: true, currency: true } });
        if (existing) return existing;
      }
      throw error;
    }
  }

  async track(orderNo: string, email: string) {
    const order = await this.prisma.order.findFirst({
      where: { orderNo, customer: { email: email.trim().toLowerCase() } },
      select: {
        orderNo: true,
        status: true,
        paymentStatus: true,
        orderDate: true,
        shippedDate: true,
        deliveredDate: true,
        totalAmount: true,
        taxAmount: true,
        shippingCost: true,
        items: { select: { sku: true, productName: true, quantity: true, total: true } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  listStaff() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        items: true,
        payments: true,
      },
    });
  }

  async updateStatus(user: AuthenticatedUser, id: string, status: OrderStatusInput['status'], ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
      if (!order) throw new NotFoundException('Order not found');
      const allowed: Record<string, string[]> = {
        PENDING: ['CONFIRMED', 'CANCELLED'],
        CONFIRMED: ['SHIPPED', 'CANCELLED'],
        SHIPPED: ['DELIVERED'],
      };
      if (!allowed[order.status]?.includes(status)) throw new ConflictException('Invalid order status transition');
      if (status === 'CANCELLED') {
        if (order.paymentStatus === 'Paid') throw new ConflictException('Paid orders require a refund workflow before cancellation');
        await tx.stockReservation.updateMany({ where: { orderId: id, status: 'ACTIVE' }, data: { status: 'RELEASED' } });
      }
      if (status === 'SHIPPED') {
        const reservations = await tx.stockReservation.findMany({ where: { orderId: id, status: 'ACTIVE', OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] } });
        const allocated = new Map<string, number>();
        for (const reservation of reservations) {
          allocated.set(reservation.productId, (allocated.get(reservation.productId) ?? 0) + reservation.quantity);
          const changed = await tx.stock.updateMany({
            where: { productId: reservation.productId, warehouseId: reservation.warehouseId, quantity: { gte: reservation.quantity } },
            data: { quantity: { decrement: reservation.quantity } },
          });
          if (changed.count !== 1) throw new ConflictException('Reserved stock is no longer available; shipment blocked');
          await tx.stockMovement.create({
            data: { productId: reservation.productId, warehouseId: reservation.warehouseId, type: 'Outbound', quantity: reservation.quantity, reference: order.orderNo, notes: 'Customer order shipment' },
          });
          await tx.stockReservation.update({ where: { id: reservation.id }, data: { status: 'CONSUMED' } });
        }
        for (const item of order.items) {
          if ((allocated.get(item.productId ?? '') ?? 0) < item.quantity) throw new ConflictException('Order has incomplete or expired stock reservations; shipment blocked');
        }
      }
      const updated = await tx.order.update({
        where: { id },
        data: {
          status,
          ...(status === 'SHIPPED' ? { shippedDate: new Date() } : {}),
          ...(status === 'DELIVERED' ? { deliveredDate: new Date() } : {}),
        },
      });
      await this.audit.record({
        action: 'commerce.order.status_changed',
        entityType: 'Order',
        entityId: id,
        userId: user.id,
        ipAddress: ip,
        metadata: { orderNo: order.orderNo, from: order.status, to: status },
      }, tx);
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async confirmPayment(user: AuthenticatedUser, id: string, reference: string, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, include: { payments: true } });
      if (!order) throw new NotFoundException('Order not found');
      const pending = order.payments.find((payment) => payment.status === 'Pending');
      if (!pending) throw new ConflictException('No pending payment exists for this order');
      await tx.orderPayment.update({
        where: { id: pending.id },
        data: { status: 'Confirmed', providerReference: reference.trim(), paidAt: new Date() },
      });
      const updated = await tx.order.update({ where: { id }, data: { paymentStatus: 'Paid' } });
      await this.audit.record({
        action: 'commerce.order.payment_confirmed',
        entityType: 'Order',
        entityId: id,
        userId: user.id,
        ipAddress: ip,
        metadata: { orderNo: order.orderNo, paymentId: pending.id, providerReference: reference.trim() },
      }, tx);
      return updated;
    });
  }
}

@Controller('public/orders')
@Public()
@UseGuards(ThrottlerGuard)
class PublicOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @Throttle({ default: { limit: 5, ttl: 10 * 60 * 1000 } })
  checkout(@Body() input: CheckoutInput, @Req() request: Request) {
    return this.orders.checkout(input, request.ip);
  }

  @Get(':orderNo')
  @Throttle({ default: { limit: 10, ttl: 10 * 60 * 1000 } })
  track(@Param('orderNo') orderNo: string, @Query('email') email: string) {
    if (!email) throw new BadRequestException('Email is required to track an order');
    return this.orders.track(orderNo, email);
  }
}

@Controller('orders')
@RequirePermissions(PERMISSION_KEYS.ordersRead)
class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list() { return this.orders.listStaff(); }

  @Patch(':id/status')
  @RequirePermissions(PERMISSION_KEYS.ordersManage)
  updateStatus(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() input: OrderStatusInput, @Req() req: Request) {
    return this.orders.updateStatus(user, id, input.status, req.ip);
  }

  @Post(':id/confirm-payment')
  @RequirePermissions(PERMISSION_KEYS.accountingApprove)
  confirmPayment(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() input: PaymentConfirmInput, @Req() req: Request) {
    return this.orders.confirmPayment(user, id, input.providerReference, req.ip);
  }
}

@Module({
  imports: [AuditModule, ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }])],
  controllers: [PublicOrdersController, OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
