/* eslint-disable @typescript-eslint/require-await */
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from './products.service';

const metadata = {
  id: 'c1',
  beos_product_id: 'p1',
  slug: 'catalogue-sensor',
  manufacturer: 'Example',
  brand: null,
  mpn: 'S-1',
  model: null,
  name: 'Catalogue sensor',
  description: 'Sensor',
  category: 'Sensors',
  product_type: 'Component',
  image_url: null,
  image_source_name: null,
  image_licence_status: null,
  datasheet_url: 'https://example.com/sheet',
  specifications: { interface: 'I2C' },
  unit_price: null,
  currency: 'NPR',
  stock_status: 'out_of_stock' as const,
  source_provider: 'KiCad',
  source_url: 'https://example.com/source',
  updated_at: '2026-12-01T00:00:00Z',
  verified_at: '2026-12-01T00:00:00Z',
};
const live = {
  id: 'p1',
  sku: 'SKU1',
  slug: 'beos-sensor',
  name: 'Operational name',
  nameNe: null,
  description: null,
  descriptionNe: null,
  category: 'Old category',
  categoryNe: null,
  productType: 'Component',
  brand: null,
  manufacturer: 'Example',
  model: null,
  mpn: 'S-1',
  origin: null,
  imageUrl: null,
  imageAttribution: null,
  specifications: null,
  unitPrice: '120',
  currency: 'NPR',
  warrantyMonths: null,
  reorderLevel: 2,
  stocks: [{ quantity: 5 }],
  reservations: [{ quantity: 2 }],
  updatedAt: new Date('2026-12-02'),
};

describe('public catalogue integration', () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };
  beforeEach(() => {
    process.env.MITRA_CATALOGUE_READ_ENABLED = 'true';
    process.env.SUPABASE_URL = 'https://example.com';
    process.env.SUPABASE_ANON_KEY = 'test';
    global.fetch = jest.fn(async (url: string | URL | Request) => {
      const offset = new URL(url as string).searchParams.get('offset');
      return new Response(
        JSON.stringify(
          offset === '0'
            ? [
                metadata,
                {
                  ...metadata,
                  slug: 'unmapped',
                  beos_product_id: null,
                  verified_at: null,
                },
              ]
            : [],
        ),
      );
    }) as typeof fetch;
  });
  afterEach(() => {
    global.fetch = originalFetch;
    process.env = { ...originalEnv };
  });

  function setup() {
    const findMany = jest.fn(async (args: { select: { stocks?: unknown } }) =>
      args.select.stocks
        ? [live]
        : [
            {
              id: live.id,
              sku: live.sku,
              manufacturer: live.manufacturer,
              mpn: live.mpn,
              updatedAt: live.updatedAt,
            },
          ],
    );
    const findFirst = jest.fn(async (args: unknown) => {
      void args;
      return live;
    });
    const prisma = {
      product: { findMany, findFirst },
    } as unknown as PrismaService;
    return {
      service: new ProductsService(prisma, {} as AuditService),
      findMany,
      findFirst,
    };
  }

  it('returns mapped metadata with live BEOS price and stock only', async () => {
    const { service, findMany } = setup();
    const result = await service.publicList({
      page: 1,
      limit: 25,
      search: 'S-1',
      specKey: 'interface',
      specValue: 'I2C',
    });
    expect(result.total).toBe(2);
    const resultItems = result.items as Array<Record<string, unknown>>;
    expect(
      resultItems.find((item) => item.slug === 'catalogue-sensor'),
    ).toMatchObject({
      id: 'p1',
      sku: 'SKU1',
      slug: 'catalogue-sensor',
      documentsSlug: 'beos-sensor',
      name: 'Catalogue sensor',
      unitPrice: '120',
      currency: 'NPR',
      stockStatus: 'in_stock',
      datasheetUrl: 'https://example.com/sheet',
    });
    expect(findMany.mock.calls[0][0]).toMatchObject({
      where: { isActive: true, isPublished: true },
    });
  });

  it('uses the operational ID for detail and omits unmapped records', async () => {
    const { service, findFirst } = setup();
    await expect(service.publicGet('catalogue-sensor')).resolves.toMatchObject({
      id: 'p1',
      slug: 'catalogue-sensor',
    });
    expect(findFirst.mock.calls[0][0]).toMatchObject({
      where: { id: 'p1', isActive: true, isPublished: true },
    });
    await expect(service.publicGet('unmapped')).resolves.toMatchObject({
      slug: 'unmapped',
      stockStatus: 'out_of_stock',
      unitPrice: null,
      verificationStatus: 'unverified',
    });
    await expect(service.publicSitemap()).resolves.toMatchObject([
      { slug: 'catalogue-sensor' },
      { slug: 'unmapped' },
    ]);
  });

  it('filters out nonmatching specifications', async () => {
    const { service } = setup();
    const result = await service.publicList({
      page: 1,
      limit: 25,
      specKey: 'interface',
      specValue: 'SPI',
    });
    expect(result.total).toBe(0);
    expect(result.items).toEqual([]);
  });
});
