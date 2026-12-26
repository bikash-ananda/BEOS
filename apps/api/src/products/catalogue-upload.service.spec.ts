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

function existingCandidate(overrides: Record<string, unknown> = {}) {
  return {
    id: '123e4567-e89b-42d3-a456-426614174000',
    manufacturer: 'Example Devices',
    manufacturer_normalized: 'EXAMPLEDEVICES',
    brand: null,
    mpn: 'EX-100',
    mpn_normalized: 'EX-100',
    model: null,
    name: 'Example Devices EX-100',
    description: 'Example Devices EX-100',
    category: 'Semiconductors',
    product_type: 'Component',
    image_url: null,
    image_source_name: null,
    image_source_url: null,
    datasheet_url: null,
    specifications: {
      family: 'Example sensor',
      source_snapshot: '2022-02-02',
    },
    source_provider: 'Digi-Key KiCad Library (CC BY-SA 4.0)',
    source_record_id: 'old-source-id',
    source_url: 'https://www.digikey.com/product-detail/example/EX-100',
    licence_status: 'UNKNOWN',
    review_status: 'PENDING',
    ...overrides,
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

  it('inserts new rows and never auto-approves an image from CSV', async () => {
    const { service, importByIds } = setup();
    const id = '123e4567-e89b-42d3-a456-426614174001';
    const request = jest
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([])))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id }])));
    global.fetch = request as typeof fetch;

    await expect(
      service.upload(
        user,
        csvFile([
          {
            manufacturer: 'Example Devices',
            mpn: 'EX-101',
            name: 'Example sensor',
            category: 'Sensors and Measurement',
            sourceUrl: 'https://manufacturer.example/EX-101',
            imageUrl: 'https://assets.example/EX-101.png',
            imageSourceName: 'Example Devices',
            imageSourceUrl: 'https://manufacturer.example/EX-101',
            licenceStatus: 'APPROVED',
          },
        ]),
      ),
    ).resolves.toMatchObject({ rows: 1, inserted: 1, enriched: 0 });

    const calls = request.mock.calls as unknown as Array<
      [string, RequestInit?]
    >;
    const payload = JSON.parse(calls[1]?.[1]?.body as string) as Array<
      Record<string, unknown>
    >;
    expect(payload[0]).toMatchObject({
      source_url: 'https://manufacturer.example/EX-101',
      image_url: 'https://assets.example/EX-101.png',
      image_source_name: 'Example Devices',
      image_source_url: 'https://manufacturer.example/EX-101',
      licence_status: 'REVIEW_REQUIRED',
      review_status: 'PENDING',
    });
    expect(importByIds).toHaveBeenCalledWith(user, [id], undefined);
  });

  it('enriches only pending exact-MPN candidates and preserves existing specification keys', async () => {
    const { service, importByIds } = setup();
    const existing = existingCandidate();
    const request = jest
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([existing])))
      .mockResolvedValueOnce(new Response(JSON.stringify([existing])));
    global.fetch = request as typeof fetch;

    const result = await service.upload(
      user,
      csvFile([
        {
          manufacturer: 'Example Devices',
          mpn: 'EX-100',
          name: 'Precision environmental sensor EX-100',
          category: 'Sensors and Measurement',
          description:
            'A precision environmental sensor with digital output and extended operating range.',
          specifications: JSON.stringify({
            supply_voltage: '3.0–3.6 V',
            operating_temperature: '-40 °C to +85 °C',
          }),
          datasheetUrl: 'https://manufacturer.example/EX-100.pdf',
          sourceProvider: 'Example Devices official product page',
          sourceUrl: 'https://manufacturer.example/EX-100',
        },
      ]),
    );

    expect(result).toMatchObject({
      rows: 1,
      inserted: 0,
      enriched: 1,
      unchanged: 0,
      preserved: 0,
      categoryConflicts: 1,
    });
    const calls = request.mock.calls as unknown as Array<
      [string, RequestInit?]
    >;
    expect(calls).toHaveLength(2);
    expect(calls[1]?.[1]?.method).toBe('PATCH');
    const patch = JSON.parse(calls[1]?.[1]?.body as string) as Record<
      string,
      unknown
    >;
    expect(patch).toMatchObject({
      name: 'Precision environmental sensor EX-100',
      description:
        'A precision environmental sensor with digital output and extended operating range.',
      source_provider: 'Example Devices official product page',
      source_url: 'https://manufacturer.example/EX-100',
      source_record_id: null,
      datasheet_url: 'https://manufacturer.example/EX-100.pdf',
    });
    expect(patch).not.toHaveProperty('category');
    expect(patch).not.toHaveProperty('review_status');
    const specifications = patch.specifications as Record<string, unknown>;
    expect(specifications).toMatchObject({
      family: 'Example sensor',
      source_snapshot: '2022-02-02',
      supply_voltage: '3.0–3.6 V',
      operating_temperature: '-40 °C to +85 °C',
    });
    expect(importByIds).toHaveBeenCalledWith(user, [existing.id], undefined);
  });

  it('does not update candidates that have already been reviewed', async () => {
    const { service, importByIds } = setup();
    const existing = existingCandidate({ review_status: 'VERIFIED' });
    const request = jest
      .fn()
      .mockResolvedValue(new Response(JSON.stringify([existing])));
    global.fetch = request as typeof fetch;

    const result = await service.upload(
      user,
      csvFile([
        {
          manufacturer: 'Example Devices',
          mpn: 'EX-100',
          name: 'A much more descriptive product name',
          category: 'Sensors and Measurement',
          description: 'A longer manufacturer-sourced description.',
          sourceUrl: 'https://manufacturer.example/EX-100',
        },
      ]),
    );

    expect(result).toMatchObject({
      inserted: 0,
      enriched: 0,
      unchanged: 0,
      preserved: 1,
    });
    expect(request).toHaveBeenCalledTimes(1);
    expect(importByIds).not.toHaveBeenCalled();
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
            mpn: 'EX-102',
            name: 'Example sensor',
            category: 'Sensors and Measurement',
          },
        ]),
      )
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(BadRequestException);
    expect(
      JSON.stringify((error as BadRequestException).getResponse()),
    ).toContain('sourceUrl is required for source traceability');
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
            mpn: 'EX-103',
            name: 'Example sensor',
            category: 'Sensors and Measurement',
            sourceUrl: 'https://manufacturer.example/EX-103',
            imageUrl: 'https://assets.example/EX-103.png',
          },
        ]),
      )
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(BadRequestException);
    expect(
      JSON.stringify((error as BadRequestException).getResponse()),
    ).toContain('imageUrl requires imageSourceName and imageSourceUrl');
    expect(request).not.toHaveBeenCalled();
  });
});
