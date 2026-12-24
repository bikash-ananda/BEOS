/* eslint-disable @typescript-eslint/require-await */
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/auth-user';
import { CatalogueSyncService } from './catalogue-sync.service';

const user = { id: 'staff' } as AuthenticatedUser;
const product = {
  id: 'p1',
  slug: 'sensor',
  manufacturer: 'Example',
  mpn: 'S-1',
  isActive: true,
  isPublished: true,
  imageUrl: null,
  imageSourceName: null,
  imageSourceUrl: null,
  imageSourceVerifiedAt: null,
};
const candidate = {
  id: 'c1',
  manufacturer: 'Example',
  mpn: 'S-1',
  name: 'Sensor',
  description: null,
  category: 'Sensors',
  productType: 'Component',
  brand: null,
  model: null,
  imageUrl: null,
  datasheetUrl: null,
  specifications: { interface: 'I2C' },
  sourceProvider: 'Manufacturer',
  sourceUrl: 'https://example.com/part',
  licenceStatus: 'UNKNOWN',
  verificationStatus: 'LINKED',
  linkedProductId: 'p1',
  linkedProduct: product,
};

describe('catalogue synchronization', () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };
  afterEach(() => {
    global.fetch = originalFetch;
    process.env = { ...originalEnv };
  });

  function setup() {
    process.env.SUPABASE_URL = 'https://example.com';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test';
    let job: Record<string, unknown> | null = null;
    const findCandidate = jest.fn(async () => candidate);
    const jobs = {
      findUnique: jest.fn(async () => job),
      create: jest.fn(async ({ data }: { data: Record<string, unknown> }) => {
        job = { id: 'j1', ...data, attempts: 0 };
        return job;
      }),
      updateMany: jest.fn(
        async ({ data }: { data: Record<string, unknown> }) => {
          const attempts = data.attempts as { increment?: number } | undefined;
          job = {
            ...job,
            ...data,
            attempts: Number(job?.attempts ?? 0) + (attempts?.increment ?? 0),
          };
          return { count: 1 };
        },
      ),
    };
    const tx = { catalogueSyncJob: jobs };
    const prisma = {
      catalogueSyncJob: jobs,
      masterPartCandidate: { findUnique: findCandidate },
      $transaction: async (callback: (client: typeof tx) => unknown) =>
        callback(tx),
    } as unknown as PrismaService;
    const record = jest.fn(async () => undefined);
    return {
      service: new CatalogueSyncService(prisma, {
        record,
      } as unknown as AuditService),
      findCandidate,
      getJob: () => job,
      record,
    };
  }

  it('records failures and retries the same approved publication', async () => {
    const { service, getJob } = setup();
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(
        new Response(null, { status: 204 }),
      ) as typeof fetch;
    await expect(service.publish(user, 'c1', true)).resolves.toMatchObject({
      status: 'FAILED',
    });
    expect(getJob()).toMatchObject({ status: 'FAILED', attempts: 1 });
    await expect(service.retry(user, 'p1')).resolves.toMatchObject({
      status: 'SYNCED',
    });
    expect(getJob()).toMatchObject({ status: 'SYNCED', attempts: 2 });
  });

  it('requires approval and refuses changed publication data on retry', async () => {
    const { service, findCandidate } = setup();
    const request = jest.fn(async () => new Response(null, { status: 503 }));
    global.fetch = request as typeof fetch;
    await expect(service.publish(user, 'c1', false)).rejects.toThrow(
      'approval',
    );
    await service.publish(user, 'c1', true);
    findCandidate.mockResolvedValue({ ...candidate, name: 'Changed' });
    await expect(service.retry(user, 'p1')).resolves.toMatchObject({
      status: 'FAILED',
    });
    expect(request).toHaveBeenCalledTimes(1);
  });
});
