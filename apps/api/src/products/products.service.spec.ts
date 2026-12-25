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
  it('normalizes SKU and saves optional Nepali catalogue fields', async () => {
    const createCalls: unknown[] = [];
    const create = jest.fn((args: unknown) => {
      createCalls.push(args);
      return Promise.resolve({
        id: 'product-1',
        sku: 'BE-CTRL-01',
        name: 'Control Board',
      });
    });
    const record = jest.fn(() => Promise.resolve(undefined));
    const prisma = {
      product: { create },
    } as unknown as PrismaService;
    const audit = { record } as unknown as AuditService;
    const service = new ProductsService(prisma, audit);

    await service.create(writer, {
      sku: ' be-ctrl-01 ',
      name: 'Control Board',
      nameNe: ' कन्ट्रोल बोर्ड ',
      descriptionNe: '  कन्ट्रोलर मोड्युल  ',
      category: 'Controllers',
      categoryNe: 'कन्ट्रोलर',
      productSource: 'IN_HOUSE_ASSEMBLED',
      productType: 'Module',
      unitPrice: 2500,
    });

    const data = (createCalls[0] as { data: Record<string, unknown> }).data;
    expect(data).toMatchObject({
      sku: 'BE-CTRL-01',
      name: 'Control Board',
      nameNe: 'कन्ट्रोल बोर्ड',
      descriptionNe: 'कन्ट्रोलर मोड्युल',
      categoryNe: 'कन्ट्रोलर',
      productSource: 'IN_HOUSE_ASSEMBLED',
      slug: 'control-board-bectrl01',
      currency: 'NPR',
      productType: 'Module',
    });
    expect(data.costPrice).toBeNull();
    expect(data).not.toHaveProperty('isPublished');
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'product.created',
        entityType: 'Product',
        entityId: 'product-1',
      }),
    );
  });

  it('rejects cost-price writes from product writers without accounting permission', async () => {
    const create = jest.fn();
    const service = new ProductsService(
      { product: { create } } as unknown as PrismaService,
      { record: jest.fn() } as unknown as AuditService,
    );

    await expect(
      service.create(writer, {
        sku: 'BE-COST-01',
        name: 'Cost Protected Part',
        category: 'Components',
        unitPrice: 100,
        costPrice: 70,
      }),
    ).rejects.toThrow('Accounting write permission is required');
    expect(create).not.toHaveBeenCalled();
  });

  it('returns cost price only to users with accounting read permission', async () => {
    const accountant: AuthenticatedUser = {
      ...writer,
      permissions: [
        ...writer.permissions,
        'accounting.read',
        'accounting.write',
      ],
    };
    const create = jest.fn(() =>
      Promise.resolve({
        id: 'product-cost',
        sku: 'BE-COST-02',
        costPrice: '70',
      }),
    );
    const service = new ProductsService(
      { product: { create } } as unknown as PrismaService,
      {
        record: jest.fn(() => Promise.resolve(undefined)),
      } as unknown as AuditService,
    );

    const result = await service.create(accountant, {
      sku: 'BE-COST-02',
      name: 'Finance Controlled Part',
      category: 'Components',
      unitPrice: 100,
      costPrice: 70,
    });

    expect(result).toHaveProperty('costPrice', '70');
  });

  it('keeps unpublished and inactive products out of the public catalogue', async () => {
    const findManyCalls: unknown[] = [];
    const findMany = jest.fn((args: unknown) => {
      findManyCalls.push(args);
      return Promise.resolve([]);
    });
    const count = jest.fn(() => Promise.resolve(0));
    const transaction = jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    const prisma = {
      product: { findMany, count },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {} as unknown as AuditService);

    await service.publicList({ page: 1, limit: 25 });

    const args = findManyCalls[0] as {
      where: Record<string, unknown>;
      select: Record<string, unknown>;
    };
    expect(args.where).toEqual({ isActive: true, isPublished: true });
    expect(args.select).not.toHaveProperty('costPrice');
    expect(args.select).not.toHaveProperty('imageSourceName');
    expect(args.select).not.toHaveProperty('imageSourceUrl');
    expect(transaction).toHaveBeenCalledTimes(1);
  });

  it('returns Nepali catalogue copy with English fallback and no internal fields', async () => {
    const rows = [
      {
        id: 'product-2',
        sku: 'BE-SENSOR-01',
        name: 'Temperature Sensor',
        nameNe: 'तापक्रम सेन्सर',
        description: 'Digital temperature sensor',
        descriptionNe: null,
        category: 'Sensors',
        categoryNe: 'सेन्सर',
      },
    ];
    const findManyCalls: unknown[] = [];
    const findMany = jest.fn((args: unknown) => {
      findManyCalls.push(args);
      return Promise.resolve(rows);
    });
    const count = jest.fn(() => Promise.resolve(1));
    const transaction = jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    const prisma = {
      product: { findMany, count },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {} as unknown as AuditService);

    const result = await service.publicList({ page: 1, limit: 25, lang: 'ne' });

    expect(result.items[0]).toMatchObject({
      name: 'तापक्रम सेन्सर',
      description: 'Digital temperature sensor',
      category: 'सेन्सर',
    });
    expect(result.items[0]).not.toHaveProperty('nameNe');
    expect(result.items[0]).not.toHaveProperty('descriptionNe');
    expect(result.items[0]).not.toHaveProperty('categoryNe');
    expect(result.items[0]).not.toHaveProperty('costPrice');

    const args = findManyCalls[0] as {
      select: Record<string, unknown>;
    };
    expect(args.select).toMatchObject({
      nameNe: true,
      descriptionNe: true,
      categoryNe: true,
    });
  });
  it('returns only aggregate available stock after active reservations', async () => {
    const rows = [
      {
        id: 'product-stock',
        sku: 'BE-ESP32-01',
        name: 'ESP32 Board',
        nameNe: null,
        description: null,
        descriptionNe: null,
        category: 'Controllers',
        categoryNe: null,
        productType: 'Component',
        reorderLevel: 12,
        stocks: [{ quantity: 8 }, { quantity: 7 }],
        reservations: [{ quantity: 4 }],
      },
    ];
    const findMany = jest.fn(() => Promise.resolve(rows));
    const count = jest.fn(() => Promise.resolve(1));
    const transaction = jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    const prisma = {
      product: { findMany, count },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {} as unknown as AuditService);

    const result = await service.publicList({ page: 1, limit: 25 });

    expect(result.items[0]).toMatchObject({
      stockStatus: 'in_stock',
    });
    expect(result.items[0]).not.toHaveProperty('stocks');
    expect(result.items[0]).not.toHaveProperty('reservations');
    expect(result.items[0]).not.toHaveProperty('reorderLevel');
    expect(result.items[0]).not.toHaveProperty('costPrice');
  });

  it('reports physical products with no available stock as out of stock', async () => {
    const rows = [
      {
        id: 'product-empty',
        sku: 'BE-ESP32-EMPTY',
        name: 'ESP32 Board',
        nameNe: null,
        description: null,
        descriptionNe: null,
        category: 'Controllers',
        categoryNe: null,
        productType: 'Component',
        reorderLevel: 10,
        stocks: [{ quantity: 5 }],
        reservations: [{ quantity: 5 }],
      },
    ];
    const findMany = jest.fn(() => Promise.resolve(rows));
    const count = jest.fn(() => Promise.resolve(1));
    const transaction = jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    const prisma = {
      product: { findMany, count },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {} as unknown as AuditService);

    const result = await service.publicList({ page: 1, limit: 25 });

    expect(result.items[0]).toMatchObject({ stockStatus: 'out_of_stock' });
  });

  it('does not report service products as zero-stock physical inventory', async () => {
    const rows = [
      {
        id: 'service-1',
        sku: 'BE-SVC-01',
        name: 'PCB Design',
        nameNe: null,
        description: null,
        descriptionNe: null,
        category: 'Services',
        categoryNe: null,
        productType: 'Service',
        reorderLevel: 0,
        stocks: [],
        reservations: [],
      },
    ];
    const findMany = jest.fn(() => Promise.resolve(rows));
    const count = jest.fn(() => Promise.resolve(1));
    const transaction = jest.fn((operations: Promise<unknown>[]) =>
      Promise.all(operations),
    );
    const prisma = {
      product: { findMany, count },
      $transaction: transaction,
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {} as unknown as AuditService);

    const result = await service.publicList({ page: 1, limit: 25 });

    expect(result.items[0]).toMatchObject({
      stockStatus: 'not_stocked',
    });
  });
  it('does not expose internal image provenance in the public product detail response', async () => {
    const findFirst = jest.fn((args: { select: Record<string, unknown> }) => {
      void args;
      return Promise.resolve({
        id: 'product-public',
        sku: 'BE-ESP32-01',
        name: 'ESP32 Board',
        nameNe: null,
        slug: 'esp32-board',
        description: 'Development board',
        descriptionNe: null,
        category: 'Controllers',
        categoryNe: null,
        productType: 'Component',
        brand: 'Espressif',
        manufacturer: 'Espressif Systems',
        model: 'ESP32-DevKitC',
        mpn: 'ESP32-DEVKITC',
        origin: 'China',
        imageUrl: 'https://assets.example.test/esp32.jpg',
        imageAttribution: 'Manufacturer permission',
        specifications: { voltage: '3.3 V' },
        unitPrice: '1200',
        currency: 'NPR',
        warrantyMonths: 3,
        reorderLevel: 0,
        stocks: [],
        reservations: [],
      });
    });
    const prisma = {
      product: { findFirst },
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {} as unknown as AuditService);

    const result = await service.publicGet('esp32-board');

    expect(result).toMatchObject({
      imageUrl: 'https://assets.example.test/esp32.jpg',
      imageAttribution: 'Manufacturer permission',
      unitPrice: '1200',
      currency: 'NPR',
      specifications: { voltage: '3.3 V' },
      stockStatus: 'out_of_stock',
    });
    expect(result).not.toHaveProperty('imageSourceName');
    expect(result).not.toHaveProperty('imageSourceUrl');
    const args = findFirst.mock.calls[0]?.[0];
    expect(args.select).not.toHaveProperty('imageSourceName');
    expect(args.select).not.toHaveProperty('imageSourceUrl');
  });

  it('deactivates a product, removes it from publication and records an audit event', async () => {
    const findUnique = jest.fn(() =>
      Promise.resolve({ id: 'product-lifecycle', isActive: true }),
    );
    const update = jest.fn(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: 'product-lifecycle', ...data }),
    );
    const record = jest.fn(() => Promise.resolve(undefined));
    const prisma = {
      product: { findUnique, update },
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {
      record,
    } as unknown as AuditService);

    const result = await service.setActive(writer, 'product-lifecycle', false);

    expect(update).toHaveBeenCalledWith({
      where: { id: 'product-lifecycle' },
      data: { isActive: false, isPublished: false },
    });
    expect(result.isActive).toBe(false);
    expect(result.isPublished).toBe(false);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'product.deactivated',
        entityType: 'Product',
        entityId: 'product-lifecycle',
      }),
    );
  });

  it('reactivates a product without automatically republishing it', async () => {
    const findUnique = jest.fn(() =>
      Promise.resolve({ id: 'product-lifecycle', isActive: false }),
    );
    const update = jest.fn(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: 'product-lifecycle', isPublished: false, ...data }),
    );
    const prisma = {
      product: { findUnique, update },
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {
      record: jest.fn(() => Promise.resolve(undefined)),
    } as unknown as AuditService);

    const result = await service.setActive(writer, 'product-lifecycle', true);

    expect(update).toHaveBeenCalledWith({
      where: { id: 'product-lifecycle' },
      data: { isActive: true },
    });
    expect(result.isPublished).toBe(false);
  });

  it('blocks publishing an image without recorded source provenance', async () => {
    const findUnique = jest.fn(() =>
      Promise.resolve({
        id: 'product-3',
        imageUrl: 'https://cdn.example.com/board.jpg',
        imageSourceName: null,
        imageSourceUrl: null,
      }),
    );
    const update = jest.fn();
    const prisma = {
      product: { findUnique, update },
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {
      record: jest.fn(),
    } as unknown as AuditService);

    await expect(
      service.setPublished(writer, 'product-3', true),
    ).rejects.toThrow(
      'Add the image source name and official product/source page URL',
    );
    expect(update).not.toHaveBeenCalled();
  });

  it('records the image source review time when publishing a sourced image', async () => {
    const findUnique = jest.fn(() =>
      Promise.resolve({
        id: 'product-4',
        imageUrl: 'https://cdn.example.com/board.jpg',
        imageSourceName: 'Manufacturer',
        imageSourceUrl: 'https://manufacturer.example.com/board',
      }),
    );
    const update = jest.fn(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: 'product-4', ...data }),
    );
    const record = jest.fn(() => Promise.resolve(undefined));
    const prisma = {
      product: { findUnique, update },
    } as unknown as PrismaService;
    const service = new ProductsService(prisma, {
      record,
    } as unknown as AuditService);

    await service.setPublished(writer, 'product-4', true);

    expect(update).toHaveBeenCalled();
    const updateArgs = update.mock.calls[0]?.[0];
    expect(updateArgs?.data.isPublished).toBe(true);
    expect(updateArgs?.data.imageSourceVerifiedAt).toBeInstanceOf(Date);
  });

  it('marks catalogue-only parts as availability-on-request, not out of stock', async () => {
    const previous = {
      enabled: process.env.MITRA_CATALOGUE_READ_ENABLED,
      url: process.env.SUPABASE_URL,
      key: process.env.SUPABASE_ANON_KEY,
    };
    process.env.MITRA_CATALOGUE_READ_ENABLED = 'true';
    process.env.SUPABASE_URL = 'https://catalogue.example.test';
    process.env.SUPABASE_ANON_KEY = 'test-anon-key';
    const fetchMock = jest.spyOn(global, 'fetch').mockImplementation(
      (input) =>
        Promise.resolve(
          new Response(
            JSON.stringify(
              new URL(String(input)).searchParams.get('offset') === '0'
                ? [
                    {
                      id: 'catalogue-1',
                      beos_product_id: null,
                      slug: 'onsemi-test-part',
                      manufacturer: 'onsemi',
                      brand: 'onsemi',
                      mpn: 'TEST123',
                      model: null,
                      name: 'Test semiconductor',
                      description: 'Catalogue-only part',
                      category: 'Semiconductors',
                      product_type: 'Component',
                      image_url: null,
                      image_source_name: null,
                      image_licence_status: null,
                      datasheet_url: null,
                      specifications: { voltage: '5 V' },
                      unit_price: null,
                      currency: 'NPR',
                      stock_status: 'out_of_stock',
                      source_provider: 'Test source',
                      source_url: 'https://example.test/part',
                      updated_at: '2026-12-25T00:00:00.000Z',
                      verified_at: null,
                    },
                  ]
                : [],
            ),
            {
              status: 200,
              headers: { 'content-type': 'application/json' },
            },
          ),
        ),
    );
    try {
      const service = new ProductsService(
        { product: { findMany: jest.fn() } } as unknown as PrismaService,
        {} as unknown as AuditService,
      );
      const result = await service.publicList({ page: 1, limit: 25 });
      expect(result.total).toBe(1);
      expect(result.items[0]).toMatchObject({
        id: 'catalogue-1',
        stockStatus: 'not_stocked',
        unitPrice: null,
        verificationStatus: 'unverified',
      });
    } finally {
      fetchMock.mockRestore();
      if (previous.enabled === undefined) {
        delete process.env.MITRA_CATALOGUE_READ_ENABLED;
      } else {
        process.env.MITRA_CATALOGUE_READ_ENABLED = previous.enabled;
      }
      if (previous.url === undefined) {
        delete process.env.SUPABASE_URL;
      } else {
        process.env.SUPABASE_URL = previous.url;
      }
      if (previous.key === undefined) {
        delete process.env.SUPABASE_ANON_KEY;
      } else {
        process.env.SUPABASE_ANON_KEY = previous.key;
      }
    }
  });
});
