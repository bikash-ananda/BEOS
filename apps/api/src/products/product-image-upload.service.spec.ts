import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ProductImageUploadService } from './product-image-upload.service';

const user: AuthenticatedUser = {
  id: 'admin-1',
  email: 'admin@example.com',
  fullName: 'Admin',
  branch: null,
  department: null,
  roles: ['Super Admin'],
  permissions: ['products.read', 'products.manage'],
  sessionFamilyId: 'session-1',
};

const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);

describe('ProductImageUploadService', () => {
  const originalUrl = process.env.SUPABASE_URL;
  const originalKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  beforeEach(() => {
    process.env.SUPABASE_URL = 'https://project.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'server-only-test-key';
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    else process.env.SUPABASE_SERVICE_ROLE_KEY = originalKey;
  });

  it('uploads a valid image and keeps its licence pending review', async () => {
    const update = jest.fn().mockResolvedValue({
      id: 'candidate-1',
      imageUrl: 'https://project.supabase.co/storage/v1/object/public/mitra-product-images/test.png',
      imageSourceName: 'Manufacturer',
      imageSourceUrl: 'https://manufacturer.example/products/part',
      licenceStatus: 'REVIEW_REQUIRED',
    });
    const prisma = {
      masterPartCandidate: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'candidate-1',
          manufacturer: 'Acme',
          mpn: 'ABC-123',
          verificationStatus: 'PENDING',
        }),
        update,
      },
    } as unknown as PrismaService;
    const record = jest.fn().mockResolvedValue(undefined);
    const audit = { record } as unknown as AuditService;
    jest.spyOn(global, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));

    const service = new ProductImageUploadService(prisma, audit);
    const result = await service.upload(
      user,
      'candidate-1',
      { buffer: png, mimetype: 'image/png', size: png.length },
      'Manufacturer',
      'https://manufacturer.example/products/part',
      '127.0.0.1',
    );

    expect(result.licenceStatus).toBe('REVIEW_REQUIRED');
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ licenceStatus: 'REVIEW_REQUIRED' }),
      }),
    );
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'product.master_part_image_uploaded',
        entityId: 'candidate-1',
      }),
    );
  });

  it('rejects a file whose declared MIME type does not match its signature', async () => {
    const prisma = {
      masterPartCandidate: { findUnique: jest.fn(), update: jest.fn() },
    } as unknown as PrismaService;
    const service = new ProductImageUploadService(
      prisma,
      { record: jest.fn() } as unknown as AuditService,
    );

    await expect(
      service.upload(
        user,
        'candidate-1',
        { buffer: png, mimetype: 'image/jpeg', size: png.length },
        'Manufacturer',
        'https://manufacturer.example/products/part',
      ),
    ).rejects.toThrow('Only valid JPEG, PNG and WebP images are accepted');
  });

  it('rejects an absent image source name before uploading', async () => {
    const prisma = {
      masterPartCandidate: { findUnique: jest.fn(), update: jest.fn() },
    } as unknown as PrismaService;
    const service = new ProductImageUploadService(
      prisma,
      { record: jest.fn() } as unknown as AuditService,
    );

    await expect(
      service.upload(
        user,
        'candidate-1',
        { buffer: png, mimetype: 'image/png', size: png.length },
        undefined as unknown as string,
        'https://manufacturer.example/products/part',
      ),
    ).rejects.toThrow('Image source name is required');
  });
  it('rejects a missing candidate without attempting a storage upload', async () => {
    const prisma = {
      masterPartCandidate: {
        findUnique: jest.fn().mockResolvedValue(null),
        update: jest.fn(),
      },
    } as unknown as PrismaService;
    const storage = jest.spyOn(global, 'fetch');
    const service = new ProductImageUploadService(
      prisma,
      { record: jest.fn() } as unknown as AuditService,
    );

    await expect(
      service.upload(
        user,
        'missing-candidate',
        { buffer: png, mimetype: 'image/png', size: png.length },
        'Manufacturer',
        'https://manufacturer.example/products/part',
      ),
    ).rejects.toThrow('Master part candidate not found');
    expect(storage).not.toHaveBeenCalled();
  });

});