import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { SupabaseCandidateImportService } from './supabase-candidate-import.service';

const reviewer: AuthenticatedUser = {
  id: 'reviewer-1',
  email: 'reviewer@example.com',
  fullName: 'Catalogue Reviewer',
  branch: null,
  department: null,
  roles: ['Product Manager'],
  permissions: ['products.read', 'products.manage'],
  sessionFamilyId: 'session-1',
};

const row = {
  manufacturer: 'Example Devices',
  manufacturer_normalized: 'EXAMPLEDEVICES',
  brand: null,
  mpn: 'EX-100',
  mpn_normalized: 'EX-100',
  model: null,
  name: 'Example Device EX-100',
  description: null,
  category: 'Components',
  product_type: 'Component',
  image_url: null,
  image_source_name: null,
  image_source_url: null,
  datasheet_url: 'https://example.com/ex-100.pdf',
  specifications: { footprint: 'DIP-8' },
  source_provider: 'Approved library',
  source_record_id: 'record-1',
  source_url: 'https://example.com/ex-100',
  licence_status: 'APPROVED',
  review_status: 'PENDING',
};

describe('SupabaseCandidateImportService', () => {
  const originalUrl = process.env.SUPABASE_URL;
  const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const originalFetch = global.fetch;

  afterEach(() => {
    if (originalUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('adds pending records to the review queue without approving or publishing them', async () => {
    process.env.SUPABASE_URL = 'https://catalogue.example.supabase.co/';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
    const findMany = jest.fn().mockResolvedValue([]);
    let createdData: unknown;
    const createMany = jest.fn(({ data }: { data: unknown }) => {
      createdData = data;
      return Promise.resolve({ count: 1 });
    });
    const updateMany = jest.fn();
    const record = jest.fn().mockResolvedValue(undefined);
    const prisma = {
      masterPartCandidate: { findMany, createMany, updateMany },
    } as unknown as PrismaService;
    const service = new SupabaseCandidateImportService(prisma, {
      record,
    } as unknown as AuditService);
    const fetchMock = (jest.fn() as jest.MockedFunction<typeof fetch>)
      .mockResolvedValueOnce(new Response(JSON.stringify([row])))
      .mockResolvedValueOnce(new Response('[]'));
    global.fetch = fetchMock;

    await expect(service.importPending(reviewer, '127.0.0.1')).resolves.toEqual(
      { read: 1, created: 1, refreshed: 0, preserved: 0 },
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(createdData).toMatchObject([
      {
        manufacturer: row.manufacturer,
        mpn: row.mpn,
        verificationStatus: 'PENDING',
        licenceStatus: 'APPROVED',
      },
    ]);
    expect(updateMany).not.toHaveBeenCalled();
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'product.master_part_supabase_imported',
        userId: reviewer.id,
        metadata: { read: 1, created: 1, refreshed: 0, preserved: 0 },
      }),
    );
  });

  it('refreshes pending records and preserves reviewed records', async () => {
    process.env.SUPABASE_URL = 'https://catalogue.example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
    const findMany = jest.fn().mockResolvedValueOnce([
      {
        id: 'pending-1',
        manufacturerNormalized: row.manufacturer_normalized,
        mpnNormalized: row.mpn_normalized,
        verificationStatus: 'PENDING',
      },
      {
        id: 'verified-1',
        manufacturerNormalized: row.manufacturer_normalized,
        mpnNormalized: 'EX-101',
        verificationStatus: 'VERIFIED',
      },
    ]);
    let updatedData: unknown;
    const updateMany = jest.fn(({ data }: { data: unknown }) => {
      updatedData = data;
      return Promise.resolve({ count: 1 });
    });
    const createMany = jest.fn();
    const prisma = {
      masterPartCandidate: { findMany, createMany, updateMany },
    } as unknown as PrismaService;
    const service = new SupabaseCandidateImportService(prisma, {
      record: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditService);
    global.fetch = (jest.fn() as jest.MockedFunction<typeof fetch>)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            row,
            { ...row, mpn: 'EX-101', mpn_normalized: 'EX-101' },
          ]),
        ),
      )
      .mockResolvedValueOnce(new Response('[]'));

    await expect(service.importPending(reviewer)).resolves.toEqual({
      read: 2,
      created: 0,
      refreshed: 1,
      preserved: 1,
    });
    expect(updatedData).toMatchObject({ name: row.name });
    expect(updatedData).not.toHaveProperty('verificationStatus');
    expect(createMany).not.toHaveBeenCalled();
  });

  it('preserves a record reviewed after the batch lookup', async () => {
    process.env.SUPABASE_URL = 'https://catalogue.example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
    const updateMany = jest.fn().mockResolvedValue({ count: 0 });
    const prisma = {
      masterPartCandidate: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'pending-1',
            manufacturerNormalized: row.manufacturer_normalized,
            mpnNormalized: row.mpn_normalized,
            verificationStatus: 'PENDING',
          },
        ]),
        createMany: jest.fn(),
        updateMany,
      },
    } as unknown as PrismaService;
    const service = new SupabaseCandidateImportService(prisma, {
      record: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditService);
    global.fetch = (jest.fn() as jest.MockedFunction<typeof fetch>)
      .mockResolvedValueOnce(new Response(JSON.stringify([row])))
      .mockResolvedValueOnce(new Response('[]'));

    await expect(service.importPending(reviewer)).resolves.toEqual({
      read: 1,
      created: 0,
      refreshed: 0,
      preserved: 1,
    });
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'pending-1', verificationStatus: 'PENDING' },
      }),
    );
  });

  it('mirrors only the newly inserted candidate IDs for a bulk batch', async () => {
    process.env.SUPABASE_URL = 'https://catalogue.example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
    const id = '123e4567-e89b-42d3-a456-426614174000';
    const findMany = jest.fn().mockResolvedValue([]);
    const createMany = jest.fn().mockResolvedValue({ count: 1 });
    const prisma = {
      masterPartCandidate: { findMany, createMany, updateMany: jest.fn() },
    } as unknown as PrismaService;
    const service = new SupabaseCandidateImportService(prisma, {
      record: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditService);
    const request = jest
      .fn()
      .mockResolvedValue(new Response(JSON.stringify([{ ...row, id }])));
    global.fetch = request as typeof fetch;

    await expect(service.importByIds(reviewer, [id])).resolves.toEqual({
      read: 1,
      created: 1,
      refreshed: 0,
      preserved: 0,
    });
    const [url] = request.mock.calls[0] as unknown as [string];
    expect(new URL(url).searchParams.get('id')).toBe('in.(' + id + ')');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('mirrors batches larger than one page without skipping IDs', async () => {
    process.env.SUPABASE_URL = 'https://catalogue.example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
    const ids = Array.from(
      { length: 300 },
      (_, index) =>
        '00000000-0000-4000-8000-' + String(index + 1).padStart(12, '0'),
    );
    const findMany = jest.fn().mockResolvedValue([]);
    const createMany = jest
      .fn()
      .mockResolvedValueOnce({ count: 250 })
      .mockResolvedValueOnce({ count: 50 });
    const prisma = {
      masterPartCandidate: { findMany, createMany, updateMany: jest.fn() },
    } as unknown as PrismaService;
    const service = new SupabaseCandidateImportService(prisma, {
      record: jest.fn().mockResolvedValue(undefined),
    } as unknown as AuditService);
    const request = jest
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify(ids.slice(0, 250).map((id) => ({ ...row, id }))),
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify(ids.slice(250).map((id) => ({ ...row, id }))),
        ),
      );
    global.fetch = request as typeof fetch;

    await expect(service.importByIds(reviewer, ids)).resolves.toEqual({
      read: 300,
      created: 300,
      refreshed: 0,
      preserved: 0,
    });
    expect(request).toHaveBeenCalledTimes(2);
    const calls = request.mock.calls as unknown as Array<[string]>;
    const firstUrl = new URL(calls[0]?.[0] ?? '');
    const secondUrl = new URL(calls[1]?.[0] ?? '');
    expect(firstUrl.searchParams.get('offset')).toBe('0');
    expect(secondUrl.searchParams.get('offset')).toBe('0');
    expect(firstUrl.searchParams.get('id')?.split(',')).toHaveLength(250);
    expect(secondUrl.searchParams.get('id')?.split(',')).toHaveLength(50);
  });

  it('requires server-only Supabase credentials', async () => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    const service = new SupabaseCandidateImportService(
      {} as PrismaService,
      {} as AuditService,
    );

    await expect(service.importPending(reviewer)).rejects.toThrow(
      'Supabase candidate import is not configured on the server',
    );
  });
});
