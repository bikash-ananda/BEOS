import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from './products.service';

const writer: AuthenticatedUser = {
  id: 'user-1',
  email: 'sales@example.com',
  fullName: 'Product Writer',
  branch: null,
  department: null,
  roles: ['Sales'],
  permissions: ['products.read', 'products.write'],
  sessionFamilyId: 'session-1',
};

describe('ProductsService', () => {
  it('normalizes SKU and creates unpublished NPR catalogue records', async () => {
    const create = jest.fn().mockResolvedValue({
      id: 'product-1',
      sku: 'BE-CTRL-01',
      name: 'Control Board',
    });
    const prisma = {
      product: { create },
    } as unknown as PrismaService;
    const audit = {
      record: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditService;
    const service = new ProductsService(prisma, audit);

    await service.create(writer, {
      sku: ' be-ctrl-01 ',
      name: 'Control Board',
      category: 'Controllers',
      unitPrice: 2500,
      costPrice: 1800,
    });

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        sku: 'BE-CTRL-01',
        name: 'Control Board',
        slug: 'control-board-bectrl01',
        currency: 'NPR',
        productType: 'Component',
      }),
    });
    const createInput = create.mock.calls[0]?.[0] as {
      data: Record<string, unknown>;
    };
    expect(createInput.data).not.toHaveProperty('isPublished');
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'product.created',
        entityType: 'Product',
        entityId: 'product-1',
      }),
    );
  });

  it('keeps unpublished and inactive products out of the public catalogue', async () => {
    const findMany = jest.fn().mockResolvedValue([]);
    const count = jest.fn().mockResolvedValue(0);
    const transaction = jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    const prisma = {
      product: { findMany, count },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(
      prisma,
      {} as unknown as AuditService,
    );

    await service.publicList({ page: 1, limit: 25 });

    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { isActive: true, isPublished: true },
        select: expect.not.objectContaining({ costPrice: true }),
      }),
    );
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it('returns Nepali catalogue copy with English fallback and without internal fields', async () => {
    const findMany = jest.fn().mockResolvedValue([
      {
        id: 'product-2',
        sku: 'BE-SENSOR-01',
        name: 'Temperature Sensor',
        nameNe: 'तापक्रम सेन्सर',
        description: 'Digital temperature sensor',
        descriptionNe: null,
        category: 'Sensors',
        categoryNe: 'सेन्सर',
        costPrice: 125,
      },
    ]);
    const count = jest.fn().mockResolvedValue(1);
    const prisma = {
      product: { findMany, count },
      $transaction: jest.fn((operations: Promise<unknown>[]) =>
        Promise.all(operations),
      ),
    } as unknown as PrismaService;
    const service = new ProductsService(
      prisma,
      {} as unknown as AuditService,
    );

    const result = await service.publicList({ page: 1, limit: 25, lang: 'ne' });

    expect(result.items[0]).toEqual(
      expect.objectContaining({
        name: 'तापक्रम सेन्सर',
        description: 'Digital temperature sensor',
        category: 'सेन्सर',
      }),
    );
    expect(result.items[0]).not.toHaveProperty('nameNe');
    expect(result.items[0]).not.toHaveProperty('descriptionNe');
    expect(result.items[0]).not.toHaveProperty('categoryNe');
    expect(result.items[0]).not.toHaveProperty('costPrice');
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          nameNe: true,
          descriptionNe: true,
        }),
      }),
    );
  });

  it('trims optional Nepali catalogue fields when creating products', async () => {
    const create = jest.fn().mockResolvedValue({
      id: 'product-3',
      sku: 'BE-ESP32-01',
      name: 'ESP32 Development Board',
    });
    const prisma = {
      product: { create },
    } as unknown as PrismaService;
    const audit = {
      record: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditService;
    const service = new ProductsService(prisma, audit);

    await service.create(writer, {
      sku: 'be-esp32-01',
      name: 'ESP32 Development Board',
      nameNe: ' ईएसपी३२ विकास बोर्ड ',
      descriptionNe: '  विकास बोर्ड  ',
      category: 'Microcontrollers',
      categoryNe: 'माइक्रोकन्ट्रोलर',
      productSource: 'IMPORTED',
      productType: 'Module',
      unitPrice: 1000,
      costPrice: 700,
    });

    expect(create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        nameNe: 'ईएसपी३२ विकास बोर्ड',
        descriptionNe: 'विकास बोर्ड',
        categoryNe: 'माइक्रोकन्ट्रोलर',
        productSource: 'IMPORTED',
        productType: 'Module',
      }),
    });
  });

});