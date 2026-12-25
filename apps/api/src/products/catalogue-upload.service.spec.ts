import { BadRequestException } from '@nestjs/common';
import * as XLSX from 'xlsx';
import type { AuthenticatedUser } from '../auth/auth-user';
import type { AuditService } from '../audit/audit.service';
import type { SupabaseCandidateImportService } from './supabase-candidate-import.service';
import { CatalogueUploadService } from './catalogue-upload.service';

const user: AuthenticatedUser = {
  id: 'manager-1',
  email: 'manager@example.com',
  fullName: 'Catalogue Manager',
  branch: null,
  department: null,
  roles: ['Manager'],
  permissions: ['products.read', 'products.manage'],
  sessionFamilyId: 'session-1',
};

function csvFile(rows: Array<Record<string, string>>) {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(rows),
    'Parts',
  );
  return {
    originalname: 'parts.csv',
    buffer: XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'csv',
    }) as Buffer,
  };
}

describe('CatalogueUploadService', () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;

  afterEach(() => {
    process.env = { ...originalEnv };
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  function setup() {
    process.env.SUPABASE_URL = 'https://catalogue.example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'test-service-key';
    const importByIds = jest.fn().mockResolvedValue({
      read: 1,
      created: 1,
      refreshed: 0,
      preserved: 0,
    });
    const record = jest.fn().mockResolvedValue(undefined);
    const service = new CatalogueUploadService(
      { importByIds } as unknown as SupabaseCandidateImportService,
      { record } as unknown as AuditService,
    );
    return { service, importByIds, record };
  }

  it('requires an HTTPS product source and keeps image provenance separate', async () => {
    const { service, importByIds } = setup();
    const id = '123e4567-e89b-42d3-a456-426614174000';
    const request = jest
      .fn()
      .mockResolvedValue(new Response(JSON.stringify([{ id }])));
    global.fetch = request as typeof fetch;

    await expect(
      service.upload(
        user,
        csvFile([
          {
            manufacturer: 'Example Devices',
            mpn: 'EX-100',
            name: 'Example sensor',
            category: 'Sensors and Measurement',
            sourceUrl: 'https://manufacturer.example/EX-100',
            imageUrl: 'https://assets.example/EX-100.png',
            imageSourceName: 'Example Devices',
            imageSourceUrl: 'https://manufacturer.example/EX-100',
            licenceStatus: 'APPROVED',
          },
        ]),
      ),
    ).resolves.toMatchObject({ rows: 1, inserted: 1 });

    const [, init] = request.mock.calls[0] as unknown as [string, RequestInit];
    const payload = JSON.parse(init.body as string) as Array<
      Record<string, unknown>
    >;
    expect(payload[0]).toMatchObject({
      source_url: 'https://manufacturer.example/EX-100',
      image_url: 'https://assets.example/EX-100.png',
      image_source_name: 'Example Devices',
      image_source_url: 'https://manufacturer.example/EX-100',
      licence_status: 'APPROVED',
      review_status: 'PENDING',
    });
    expect(importByIds).toHaveBeenCalledWith(user, [id], undefined);
  });

  it('rejects rows without a product source URL before contacting Supabase', async () => {
    const { service } = setup();
    const request = jest.fn();
    global.fetch = request as typeof fetch;

    const error = await service
      .upload(
        user,
        csvFile([
          {
            manufacturer: 'Example Devices',
            mpn: 'EX-101',
            name: 'Example sensor',
            category: 'Sensors and Measurement',
          },
        ]),
      )
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      issues: expect.arrayContaining([
        expect.stringContaining(
          'sourceUrl is required for source traceability',
        ),
      ]),
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('rejects an image URL without its own source and rights provenance', async () => {
    const { service } = setup();
    const request = jest.fn();
    global.fetch = request as typeof fetch;

    const error = await service
      .upload(
        user,
        csvFile([
          {
            manufacturer: 'Example Devices',
            mpn: 'EX-102',
            name: 'Example sensor',
            category: 'Sensors and Measurement',
            sourceUrl: 'https://manufacturer.example/EX-102',
            imageUrl: 'https://assets.example/EX-102.png',
          },
        ]),
      )
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toMatchObject({
      issues: expect.arrayContaining([
        expect.stringContaining(
          'imageUrl requires imageSourceName and imageSourceUrl',
        ),
      ]),
    });
    expect(request).not.toHaveBeenCalled();
  });
});
