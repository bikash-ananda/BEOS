/* eslint-disable prettier/prettier */
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsInt,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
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
  Post,
  Req,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import type { Request } from 'express';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { AuditModule } from '../audit/audit.module';
import { AuditService } from '../audit/audit.service';
import { PERMISSION_KEYS } from '../rbac/permissions';
import { PrismaService } from '../prisma/prisma.service';

class SupplierInput {
  @IsString()
  @MaxLength(40)
  code!: string;

  @IsString()
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  contactName?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  taxNumber?: string;
}

class WarehouseInput {
  @IsString()
  @MaxLength(40)
  code!: string;

  @IsString()
  @MaxLength(160)
  name!: string;

  @IsString()
  @MaxLength(240)
  location!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  capacity!: number;
}

class SupplierProductInput {
  @IsString()
  supplierId!: string;

  @IsString()
  productId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  supplierSku?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  lastCost?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  leadTimeDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  minimumOrderQty?: number;

  @IsOptional()
  @IsBoolean()
  isPreferred?: boolean;
}

class StockAdjustmentInput {
  @IsString()
  productId!: string;

  @IsString()
  warehouseId!: string;

  @Type(() => Number)
  @IsInt()
  quantity!: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

class PurchaseItemInput {
  @IsString()
  productId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitCost!: number;
}

class TransferItemInput {
  @IsString()
  productId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;
}

class PurchaseInput {
  @IsString()
  supplierId!: string;

  @IsString()
  warehouseId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PurchaseItemInput)
  items!: PurchaseItemInput[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

class ReceiveItemInput {
  @IsString()
  itemId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;
}

class ReceiveInput {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ReceiveItemInput)
  items!: ReceiveItemInput[];
}

class ReservationInput {
  @IsString()
  productId!: string;

  @IsString()
  warehouseId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsString()
  orderId?: string;
}

class TransferInput {
  @IsString()
  sourceWarehouseId!: string;

  @IsString()
  destinationWarehouseId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TransferItemInput)
  items!: TransferItemInput[];

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

@Injectable()
class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  listSuppliers() {
    return this.prisma.supplier.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true, purchaseOrders: true } } },
    });
  }

  async createSupplier(user: AuthenticatedUser, input: SupplierInput, ip?: string) {
    const supplier = await this.prisma.supplier.create({
      data: {
        ...input,
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
      },
    });
    await this.audit.record({
      action: 'inventory.supplier.created',
      entityType: 'Supplier',
      entityId: supplier.id,
      userId: user.id,
      ipAddress: ip,
      metadata: { code: supplier.code },
    });
    return supplier;
  }

  async createWarehouse(user: AuthenticatedUser, input: WarehouseInput, ip?: string) {
    const warehouse = await this.prisma.warehouse.create({
      data: { ...input, code: input.code.trim().toUpperCase(), name: input.name.trim(), location: input.location.trim() },
    });
    await this.audit.record({
      action: 'inventory.warehouse.created',
      entityType: 'Warehouse',
      entityId: warehouse.id,
      userId: user.id,
      ipAddress: ip,
      metadata: { code: warehouse.code },
    });
    return warehouse;
  }

  async linkSupplierProduct(user: AuthenticatedUser, input: SupplierProductInput, ip?: string) {
    const [supplier, product] = await Promise.all([
      this.prisma.supplier.findFirst({ where: { id: input.supplierId, isActive: true } }),
      this.prisma.product.findFirst({ where: { id: input.productId, isActive: true } }),
    ]);
    if (!supplier || !product) throw new BadRequestException('Active supplier and product are required');
    const link = await this.prisma.supplierProduct.upsert({
      where: { supplierId_productId: { supplierId: supplier.id, productId: product.id } },
      create: { ...input, lastCost: input.lastCost === undefined ? undefined : new Prisma.Decimal(input.lastCost) },
      update: {
        supplierSku: input.supplierSku,
        lastCost: input.lastCost === undefined ? undefined : new Prisma.Decimal(input.lastCost),
        leadTimeDays: input.leadTimeDays,
        minimumOrderQty: input.minimumOrderQty,
        isPreferred: input.isPreferred,
      },
    });
    await this.audit.record({
      action: 'inventory.supplier_product.linked',
      entityType: 'SupplierProduct',
      entityId: link.id,
      userId: user.id,
      ipAddress: ip,
      metadata: { supplierId: supplier.id, productId: product.id },
    });
    return link;
  }

  async adjustStock(user: AuthenticatedUser, input: StockAdjustmentInput, ip?: string) {
    if (input.quantity === 0) throw new BadRequestException('Adjustment quantity cannot be zero');
    return this.prisma.$transaction(async (tx) => {
      const [product, warehouse] = await Promise.all([
        tx.product.findFirst({ where: { id: input.productId, isActive: true } }),
        tx.warehouse.findFirst({ where: { id: input.warehouseId, isActive: true } }),
      ]);
      if (!product || !warehouse) throw new BadRequestException('Active product and warehouse are required');
      const existing = await tx.stock.findUnique({
        where: { productId_warehouseId: { productId: product.id, warehouseId: warehouse.id } },
      });
      if (existing) await tx.$queryRaw`SELECT "id" FROM "Stock" WHERE "id" = ${existing.id} FOR UPDATE`;
      if (input.quantity < 0) {
        if (!existing) throw new ConflictException('Cannot reduce stock that does not exist');
        const reserved = await tx.stockReservation.aggregate({
          where: { productId: product.id, warehouseId: warehouse.id, status: 'ACTIVE', OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          _sum: { quantity: true },
        });
        const available = existing.quantity - (reserved._sum.quantity ?? 0);
        if (Math.abs(input.quantity) > available) throw new ConflictException('Adjustment would reduce stock below reserved quantity');
        const changed = await tx.stock.updateMany({
          where: { id: existing.id, quantity: { gte: Math.abs(input.quantity) } },
          data: { quantity: { decrement: Math.abs(input.quantity) } },
        });
        if (changed.count !== 1) throw new ConflictException('Stock changed concurrently; retry adjustment');
      } else {
        await tx.stock.upsert({
          where: { productId_warehouseId: { productId: product.id, warehouseId: warehouse.id } },
          create: { productId: product.id, warehouseId: warehouse.id, quantity: input.quantity },
          update: { quantity: { increment: input.quantity } },
        });
      }
      const movement = await tx.stockMovement.create({
        data: { productId: product.id, warehouseId: warehouse.id, type: 'Adjustment', quantity: input.quantity, notes: input.notes?.trim() || null },
      });
      await this.audit.record({
        action: 'inventory.stock.adjusted',
        entityType: 'StockMovement',
        entityId: movement.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { productId: product.id, warehouseId: warehouse.id, quantity: input.quantity },
      }, tx);
      return movement;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  listWarehouses() {
    return this.prisma.warehouse.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      include: { _count: { select: { stocks: true } } },
    });
  }

  listPurchaseOrders() {
    return this.prisma.purchaseOrder.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        supplier: { select: { id: true, code: true, name: true } },
        warehouse: { select: { id: true, code: true, name: true } },
        items: { include: { product: { select: { id: true, sku: true, name: true } } } },
      },
      take: 100,
    });
  }

  async placePurchaseOrder(user: AuthenticatedUser, id: string, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.purchaseOrder.findUnique({ where: { id } });
      if (!order) throw new NotFoundException('Purchase order not found');
      if (order.status !== 'DRAFT') throw new ConflictException('Only draft purchase orders can be placed');
      const updated = await tx.purchaseOrder.update({
        where: { id },
        data: { status: 'ORDERED', orderedAt: new Date() },
      });
      await this.audit.record({
        action: 'inventory.purchase_order.placed',
        entityType: 'PurchaseOrder',
        entityId: id,
        userId: user.id,
        ipAddress: ip,
        metadata: { purchaseNo: order.purchaseNo },
      }, tx);
      return updated;
    });
  }

  listStockLedger(productId?: string) {
    return this.prisma.stockMovement.findMany({
      where: productId ? { productId } : {},
      orderBy: { createdAt: 'desc' },
      include: {
        product: { select: { id: true, sku: true, name: true } },
        warehouse: { select: { id: true, code: true, name: true } },
      },
      take: 200,
    });
  }

  listTransfers() {
    return this.prisma.stockTransfer.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        sourceWarehouse: { select: { id: true, code: true, name: true } },
        destinationWarehouse: { select: { id: true, code: true, name: true } },
        items: { include: { product: { select: { id: true, sku: true, name: true } } } },
      },
      take: 100,
    });
  }

  async createPurchaseOrder(user: AuthenticatedUser, input: PurchaseInput, ip?: string) {
    const purchaseNo = 'MITRA-PO-' + new Date().getFullYear() + '-' + randomUUID().slice(0, 8).toUpperCase();
    return this.prisma.$transaction(async (tx) => {
      const [supplier, warehouse] = await Promise.all([
        tx.supplier.findFirst({ where: { id: input.supplierId, isActive: true } }),
        tx.warehouse.findFirst({ where: { id: input.warehouseId, isActive: true } }),
      ]);
      if (!supplier || !warehouse) throw new BadRequestException('Active supplier and warehouse are required');
      const ids = [...new Set(input.items.map((item) => item.productId))];
      const products = await tx.product.findMany({ where: { id: { in: ids }, isActive: true } });
      if (products.length !== ids.length) throw new BadRequestException('One or more products are unavailable');
      const byId = new Map(products.map((product) => [product.id, product]));
      const currency = products[0]?.currency ?? 'NPR';
      if (products.some((product) => product.currency !== currency)) {
        throw new BadRequestException('All purchase items must use the same currency');
      }
      const rows = input.items.map((item) => {
        const product = byId.get(item.productId)!;
        return { productId: product.id, orderedQty: item.quantity, unitCost: new Prisma.Decimal(item.unitCost) };
      });
      const subtotal = rows.reduce((sum, row) => sum.add(row.unitCost.mul(row.orderedQty)), new Prisma.Decimal(0));
      const order = await tx.purchaseOrder.create({
        data: {
          purchaseNo,
          supplierId: supplier.id,
          warehouseId: warehouse.id,
          currency,
          subtotal,
          total: subtotal,
          notes: input.notes?.trim() || null,
          items: { create: rows },
        },
        include: { supplier: true, warehouse: true, items: { include: { product: { select: { id: true, sku: true, name: true } } } } },
      });
      await this.audit.record({
        action: 'inventory.purchase_order.created',
        entityType: 'PurchaseOrder',
        entityId: order.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { purchaseNo, itemCount: rows.length, total: subtotal.toString() },
      }, tx);
      return order;
    });
  }

  async receivePurchaseOrder(user: AuthenticatedUser, id: string, input: ReceiveInput, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
      if (!order) throw new NotFoundException('Purchase order not found');
      if (order.status === 'CANCELLED' || order.status === 'DRAFT') {
        throw new ConflictException('Only ordered purchase orders can be received');
      }
      for (const received of input.items) {
        const item = order.items.find((row) => row.id === received.itemId);
        if (!item || item.receivedQty + received.quantity > item.orderedQty) {
          throw new BadRequestException('Received quantity exceeds the outstanding purchase quantity');
        }
        const changed = await tx.purchaseOrderItem.updateMany({
          where: { id: item.id, receivedQty: item.receivedQty },
          data: { receivedQty: { increment: received.quantity } },
        });
        if (changed.count !== 1) throw new ConflictException('Purchase item changed concurrently; retry receiving');
        await tx.stock.upsert({
          where: { productId_warehouseId: { productId: item.productId, warehouseId: order.warehouseId } },
          create: { productId: item.productId, warehouseId: order.warehouseId, quantity: received.quantity, lastRestockDate: new Date() },
          update: { quantity: { increment: received.quantity }, lastRestockDate: new Date() },
        });
        await tx.stockMovement.create({
          data: { productId: item.productId, warehouseId: order.warehouseId, type: 'Inbound', quantity: received.quantity, reference: order.purchaseNo, notes: 'Purchase receiving' },
        });
      }
      const updatedItems = await tx.purchaseOrderItem.findMany({ where: { purchaseOrderId: id } });
      const complete = updatedItems.every((item) => item.receivedQty === item.orderedQty);
      const orderUpdate = await tx.purchaseOrder.update({
        where: { id },
        data: { status: complete ? 'RECEIVED' : 'PARTIALLY_RECEIVED', ...(complete ? { receivedAt: new Date() } : {}) },
      });
      await this.audit.record({
        action: 'inventory.purchase_order.received',
        entityType: 'PurchaseOrder',
        entityId: id,
        userId: user.id,
        ipAddress: ip,
        metadata: { receivedLines: input.items.length, complete },
      }, tx);
      return orderUpdate;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async reserve(user: AuthenticatedUser, input: ReservationInput, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const stock = await tx.stock.findUnique({
        where: { productId_warehouseId: { productId: input.productId, warehouseId: input.warehouseId } },
      });
      if (!stock) throw new ConflictException('No stock is available at this warehouse');
      await tx.$queryRaw`SELECT "id" FROM "Stock" WHERE "id" = ${stock.id} FOR UPDATE`;
      const now = new Date();
      const active = await tx.stockReservation.aggregate({
        where: { productId: input.productId, warehouseId: input.warehouseId, status: 'ACTIVE', OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        _sum: { quantity: true },
      });
      const available = stock.quantity - (active._sum.quantity ?? 0);
      if (input.quantity > available) throw new ConflictException('Insufficient available stock');
      const reservation = await tx.stockReservation.create({
        data: {
          reference: 'RSV-' + randomUUID().toUpperCase(),
          productId: input.productId,
          warehouseId: input.warehouseId,
          quantity: input.quantity,
          orderId: input.orderId,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
      await this.audit.record({
        action: 'inventory.stock.reserved',
        entityType: 'StockReservation',
        entityId: reservation.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { productId: input.productId, warehouseId: input.warehouseId, quantity: input.quantity },
      }, tx);
      return { ...reservation, availableAfterReservation: available - input.quantity };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async releaseReservation(user: AuthenticatedUser, id: string, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.stockReservation.findUnique({ where: { id } });
      if (!reservation) throw new NotFoundException('Reservation not found');
      if (reservation.status !== 'ACTIVE') throw new ConflictException('Reservation is no longer active');
      const updated = await tx.stockReservation.update({ where: { id }, data: { status: 'RELEASED' } });
      await this.audit.record({
        action: 'inventory.stock.reservation_released',
        entityType: 'StockReservation',
        entityId: id,
        userId: user.id,
        ipAddress: ip,
        metadata: { reference: reservation.reference },
      }, tx);
      return updated;
    });
  }

  async createTransfer(user: AuthenticatedUser, input: TransferInput, ip?: string) {
    if (input.sourceWarehouseId === input.destinationWarehouseId) throw new BadRequestException('Choose two different warehouses');
    const transferNo = 'MITRA-ST-' + randomUUID().slice(0, 8).toUpperCase();
    return this.prisma.$transaction(async (tx) => {
      const [source, destination] = await Promise.all([
        tx.warehouse.findFirst({ where: { id: input.sourceWarehouseId, isActive: true } }),
        tx.warehouse.findFirst({ where: { id: input.destinationWarehouseId, isActive: true } }),
      ]);
      if (!source || !destination) throw new BadRequestException('Active source and destination warehouses are required');
      const ids = [...new Set(input.items.map((item) => item.productId))];
      const products = await tx.product.findMany({ where: { id: { in: ids }, isActive: true }, select: { id: true } });
      if (products.length !== ids.length) throw new BadRequestException('One or more products are unavailable');
      const transfer = await tx.stockTransfer.create({
        data: {
          transferNo,
          sourceWarehouseId: source.id,
          destinationWarehouseId: destination.id,
          notes: input.notes?.trim() || null,
          items: { create: input.items.map((item) => ({ productId: item.productId, quantity: item.quantity })) },
        },
        include: { items: true },
      });
      await this.audit.record({
        action: 'inventory.stock_transfer.created',
        entityType: 'StockTransfer',
        entityId: transfer.id,
        userId: user.id,
        ipAddress: ip,
        metadata: { transferNo, itemCount: transfer.items.length },
      }, tx);
      return transfer;
    });
  }

  async dispatchTransfer(user: AuthenticatedUser, id: string, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const transfer = await tx.stockTransfer.findUnique({ where: { id }, include: { items: true } });
      if (!transfer) throw new NotFoundException('Stock transfer not found');
      if (transfer.status !== 'DRAFT') throw new ConflictException('Only draft transfers can be dispatched');
      for (const item of transfer.items) {
        const stock = await tx.stock.findUnique({ where: { productId_warehouseId: { productId: item.productId, warehouseId: transfer.sourceWarehouseId } } });
        if (!stock) throw new ConflictException('Insufficient stock for transfer');
        await tx.$queryRaw`SELECT "id" FROM "Stock" WHERE "id" = ${stock.id} FOR UPDATE`;
        const reserved = await tx.stockReservation.aggregate({
          where: { productId: item.productId, warehouseId: transfer.sourceWarehouseId, status: 'ACTIVE', OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          _sum: { quantity: true },
        });
        const available = stock.quantity - (reserved._sum.quantity ?? 0);
        if (available < item.quantity) throw new ConflictException('Insufficient unreserved stock for transfer');
        const changed = await tx.stock.updateMany({ where: { id: stock.id, quantity: { gte: item.quantity } }, data: { quantity: { decrement: item.quantity } } });
        if (changed.count !== 1) throw new ConflictException('Stock changed concurrently; retry transfer');
        await tx.stockMovement.create({ data: { productId: item.productId, warehouseId: transfer.sourceWarehouseId, type: 'TransferOut', quantity: item.quantity, reference: transfer.transferNo } });
      }
      const updated = await tx.stockTransfer.update({ where: { id }, data: { status: 'IN_TRANSIT', shippedAt: new Date() }, include: { items: true } });
      await this.audit.record({ action: 'inventory.stock_transfer.dispatched', entityType: 'StockTransfer', entityId: id, userId: user.id, ipAddress: ip }, tx);
      return updated;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async receiveTransfer(user: AuthenticatedUser, id: string, ip?: string) {
    return this.prisma.$transaction(async (tx) => {
      const transfer = await tx.stockTransfer.findUnique({ where: { id }, include: { items: true } });
      if (!transfer) throw new NotFoundException('Stock transfer not found');
      if (transfer.status !== 'IN_TRANSIT') throw new ConflictException('Only in-transit transfers can be received');
      for (const item of transfer.items) {
        await tx.stock.upsert({
          where: { productId_warehouseId: { productId: item.productId, warehouseId: transfer.destinationWarehouseId } },
          create: { productId: item.productId, warehouseId: transfer.destinationWarehouseId, quantity: item.quantity },
          update: { quantity: { increment: item.quantity } },
        });
        await tx.stockMovement.create({ data: { productId: item.productId, warehouseId: transfer.destinationWarehouseId, type: 'TransferIn', quantity: item.quantity, reference: transfer.transferNo } });
        await tx.stockTransferItem.update({ where: { id: item.id }, data: { receivedQty: item.quantity } });
      }
      const updated = await tx.stockTransfer.update({ where: { id }, data: { status: 'RECEIVED', receivedAt: new Date() }, include: { items: true } });
      await this.audit.record({ action: 'inventory.stock_transfer.received', entityType: 'StockTransfer', entityId: id, userId: user.id, ipAddress: ip }, tx);
      return updated;
    });
  }

  async reorderAlerts() {
    const products = await this.prisma.product.findMany({
      where: { isActive: true, isPublished: true },
      select: { id: true, sku: true, name: true, nameNe: true, reorderLevel: true, stocks: { select: { quantity: true, warehouseId: true, warehouse: { select: { name: true } } } } },
      orderBy: { name: 'asc' },
    });
    const alerts: Array<{
      productId: string;
      sku: string;
      name: string;
      nameNe: string | null;
      onHand: number;
      reserved: number;
      available: number;
      reorderLevel: number;
      warehouses: Array<{ id: string; name: string; quantity: number }>;
    }> = [];
    for (const product of products) {
      const onHand = product.stocks.reduce((sum, stock) => sum + stock.quantity, 0);
      const reserved = await this.prisma.stockReservation.aggregate({
        where: { productId: product.id, status: 'ACTIVE', OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
        _sum: { quantity: true },
      });
      const available = onHand - (reserved._sum.quantity ?? 0);
      if (available <= product.reorderLevel) alerts.push({ productId: product.id, sku: product.sku, name: product.name, nameNe: product.nameNe, onHand, reserved: reserved._sum.quantity ?? 0, available, reorderLevel: product.reorderLevel, warehouses: product.stocks.map((stock) => ({ id: stock.warehouseId, name: stock.warehouse.name, quantity: stock.quantity })) });
    }
    return { items: alerts, total: alerts.length };
  }
}

@Controller('inventory')
@RequirePermissions(PERMISSION_KEYS.inventoryRead)
class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('suppliers')
  @RequirePermissions(PERMISSION_KEYS.procurementRead)
  suppliers() { return this.inventory.listSuppliers(); }

  @Post('suppliers')
  @RequirePermissions(PERMISSION_KEYS.procurementWrite)
  createSupplier(@CurrentUser() user: AuthenticatedUser, @Body() input: SupplierInput, @Req() req: Request) {
    return this.inventory.createSupplier(user, input, req.ip);
  }

  @Get('warehouses')
  warehouses() { return this.inventory.listWarehouses(); }

  @Post('warehouses')
  @RequirePermissions(PERMISSION_KEYS.inventoryManage)
  createWarehouse(@CurrentUser() user: AuthenticatedUser, @Body() input: WarehouseInput, @Req() req: Request) {
    return this.inventory.createWarehouse(user, input, req.ip);
  }

  @Post('supplier-products')
  @RequirePermissions(PERMISSION_KEYS.procurementWrite)
  linkSupplierProduct(@CurrentUser() user: AuthenticatedUser, @Body() input: SupplierProductInput, @Req() req: Request) {
    return this.inventory.linkSupplierProduct(user, input, req.ip);
  }

  @Post('stock-adjustments')
  @RequirePermissions(PERMISSION_KEYS.inventoryManage)
  adjustStock(@CurrentUser() user: AuthenticatedUser, @Body() input: StockAdjustmentInput, @Req() req: Request) {
    return this.inventory.adjustStock(user, input, req.ip);
  }

  @Get('purchase-orders')
  @RequirePermissions(PERMISSION_KEYS.procurementRead)
  purchaseOrders() { return this.inventory.listPurchaseOrders(); }

  @Post('purchase-orders')
  @RequirePermissions(PERMISSION_KEYS.procurementWrite)
  createPurchase(@CurrentUser() user: AuthenticatedUser, @Body() input: PurchaseInput, @Req() req: Request) {
    return this.inventory.createPurchaseOrder(user, input, req.ip);
  }

  @Post('purchase-orders/:id/place')
  @RequirePermissions(PERMISSION_KEYS.procurementApprove)
  placePurchase(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Req() req: Request) {
    return this.inventory.placePurchaseOrder(user, id, req.ip);
  }

  @Post('purchase-orders/:id/receive')
  @RequirePermissions(PERMISSION_KEYS.inventoryWrite)
  receivePurchase(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() input: ReceiveInput, @Req() req: Request) {
    return this.inventory.receivePurchaseOrder(user, id, input, req.ip);
  }

  @Get('stock-ledger')
  stockLedger() { return this.inventory.listStockLedger(); }

  @Get('transfers')
  transfers() { return this.inventory.listTransfers(); }

  @Post('reservations')
  @RequirePermissions(PERMISSION_KEYS.inventoryWrite)
  reserve(@CurrentUser() user: AuthenticatedUser, @Body() input: ReservationInput, @Req() req: Request) {
    return this.inventory.reserve(user, input, req.ip);
  }

  @Post('reservations/:id/release')
  @RequirePermissions(PERMISSION_KEYS.inventoryWrite)
  release(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Req() req: Request) {
    return this.inventory.releaseReservation(user, id, req.ip);
  }

  @Post('transfers')
  @RequirePermissions(PERMISSION_KEYS.inventoryWrite)
  createTransfer(@CurrentUser() user: AuthenticatedUser, @Body() input: TransferInput, @Req() req: Request) {
    return this.inventory.createTransfer(user, input, req.ip);
  }

  @Post('transfers/:id/dispatch')
  @RequirePermissions(PERMISSION_KEYS.inventoryWrite)
  dispatchTransfer(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Req() req: Request) {
    return this.inventory.dispatchTransfer(user, id, req.ip);
  }

  @Post('transfers/:id/receive')
  @RequirePermissions(PERMISSION_KEYS.inventoryWrite)
  receiveTransfer(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Req() req: Request) {
    return this.inventory.receiveTransfer(user, id, req.ip);
  }

  @Get('reorder-alerts')
  reorderAlerts() { return this.inventory.reorderAlerts(); }
}

@Module({
  imports: [AuditModule],
  controllers: [InventoryController],
  providers: [InventoryService],
  exports: [InventoryService],
})
export class InventoryModule {}
