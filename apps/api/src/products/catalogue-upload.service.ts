import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as XLSX from 'xlsx';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { SupabaseCandidateImportService } from './supabase-candidate-import.service';

type UploadRow = Record<string, unknown>;

function clean(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).trim();
  }
  return '';
}

function normalize(value: string): string {
  return value
    .normalize('NFKC')
    .trim()
    .toUpperCase()
    .replace(/[\s\u200B-\u200D]+/g, '');
}

function normalizeHeader(value: string): string {
  return value
    .trim()
    .replace(/[\s_-]+/g, '')
    .toLowerCase();
}

@Injectable()
export class CatalogueUploadService {
  constructor(
    private readonly importer: SupabaseCandidateImportService,
    private readonly audit: AuditService,
  ) {}

  async upload(
    user: AuthenticatedUser,
    file: { originalname: string; buffer: Buffer },
    ip?: string,
  ) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Choose a CSV or XLSX file');
    }

    const extension = file.originalname.toLowerCase().split('.').pop();
    if (!['csv', 'xlsx'].includes(extension || '')) {
      throw new BadRequestException('Only CSV and XLSX files are supported');
    }
    if (file.buffer.length > 10 * 1024 * 1024) {
      throw new BadRequestException('File must be 10 MB or smaller');
    }

    let rows: UploadRow[];
    try {
      const workbook = XLSX.read(file.buffer, {
        type: 'buffer',
        raw: false,
      });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) {
        throw new Error('No worksheet found');
      }
      rows = XLSX.utils.sheet_to_json<UploadRow>(sheet, { defval: '' });
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid workbook',
      );
    }

    if (!rows.length) {
      throw new BadRequestException('The file has no product rows');
    }
    if (rows.length > 5000) {
      throw new BadRequestException('Upload up to 5,000 products at a time');
    }

    const candidates: UploadRow[] = [];
    const seen = new Set<string>();
    const issues: string[] = [];

    rows.forEach((raw, index) => {
      const row = Object.fromEntries(
        Object.entries(raw).map(([name, value]) => [
          normalizeHeader(name),
          value,
        ]),
      );
      const rowNumber = index + 2;
      const manufacturer = clean(row.manufacturer);
      const mpn = clean(
        row.mpn || row.manufacturerpartnumber || row.partnumber,
      );
      const name = clean(row.name || row.productname || row.title);
      const category = clean(row.category || row.productcategory);

      if (!manufacturer || !mpn || !name || !category) {
        issues.push(
          'Row ' +
            rowNumber +
            ': manufacturer, mpn, name and category are required',
        );
        return;
      }

      const manufacturerNormalized = normalize(manufacturer);
      const mpnNormalized = normalize(mpn);
      const identity = manufacturerNormalized + ':' + mpnNormalized;
      if (seen.has(identity)) {
        issues.push('Row ' + rowNumber + ': duplicate manufacturer + MPN');
        return;
      }
      seen.add(identity);

      const parseUrl = (value: unknown, label: string) => {
        const url = clean(value);
        if (!url) return null;
        try {
          if (new URL(url).protocol !== 'https:') {
            throw new Error('HTTPS required');
          }
          return url;
        } catch {
          issues.push(
            'Row ' + rowNumber + ': ' + label + ' must be an HTTPS URL',
          );
          return null;
        }
      };

      let specifications: Record<string, unknown> = {};
      const rawSpecifications = row.specifications || row.specificationsjson;
      if (rawSpecifications) {
        try {
          const parsed: unknown =
            typeof rawSpecifications === 'string'
              ? (JSON.parse(rawSpecifications) as unknown)
              : rawSpecifications;
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Expected an object');
          }
          specifications = parsed as Record<string, unknown>;
        } catch {
          issues.push(
            'Row ' + rowNumber + ': specifications must be a JSON object',
          );
        }
      }

      const licenceStatus = (
        clean(row.licencestatus) || 'UNKNOWN'
      ).toUpperCase();
      if (
        ![
          'UNKNOWN',
          'REVIEW_REQUIRED',
          'LINK_ONLY',
          'APPROVED',
          'RESTRICTED',
        ].includes(licenceStatus)
      ) {
        issues.push('Row ' + rowNumber + ': invalid licenceStatus');
      }
      const imageUrl = parseUrl(row.imageurl, 'imageUrl');
      const imageSourceUrl = parseUrl(row.imagesourceurl, 'imageSourceUrl');
      const imageSourceName = clean(row.imagesourcename) || null;
      const sourceUrl = parseUrl(row.sourceurl, 'sourceUrl');
      if (!sourceUrl) {
        issues.push(
          'Row ' +
            rowNumber +
            ': sourceUrl is required for source traceability',
        );
      }
      if (imageUrl && (!imageSourceName || !imageSourceUrl)) {
        issues.push(
          'Row ' +
            rowNumber +
            ': imageUrl requires imageSourceName and imageSourceUrl',
        );
      }

      candidates.push({
        manufacturer,
        manufacturer_normalized: manufacturerNormalized,
        brand: clean(row.brand) || null,
        mpn,
        mpn_normalized: mpnNormalized,
        model: clean(row.model) || null,
        name,
        description: clean(row.description) || null,
        category,
        product_type: clean(row.producttype) || 'Component',
        image_url: imageUrl,
        image_source_name: imageSourceName,
        image_source_url: imageSourceUrl,
        datasheet_url: parseUrl(row.datasheeturl, 'datasheetUrl'),
        specifications,
        source_provider:
          clean(row.sourceprovider) ||
          (sourceUrl ? new URL(sourceUrl).hostname : 'MANUAL_IMPORT'),
        source_record_id: clean(row.sourcerecordid) || null,
        source_url: sourceUrl,
        licence_status: licenceStatus,
        review_status: 'PENDING',
        review_notes:
          'Bulk imported as pending; verify exact MPN, technical details, source and image rights before publication.',
      });
    });

    if (issues.length) {
      throw new BadRequestException({
        message: 'Correct the file rows and upload again',
        issueCount: issues.length,
        issues: issues.slice(0, 30),
      });
    }

    const configuredUrl = process.env.SUPABASE_URL;
    const base = configuredUrl?.endsWith('/')
      ? configuredUrl.slice(0, -1)
      : configuredUrl;
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !secret) {
      throw new ServiceUnavailableException(
        'Public catalogue import is not configured',
      );
    }

    let inserted = 0;
    const insertedIds: string[] = [];
    for (let offset = 0; offset < candidates.length; offset += 100) {
      const response = await fetch(
        base +
          '/rest/v1/mitra_catalogue_candidates?on_conflict=manufacturer_normalized,mpn_normalized',
        {
          method: 'POST',
          headers: {
            apikey: secret,
            authorization: 'Bearer ' + secret,
            'content-type': 'application/json',
            prefer: 'resolution=ignore-duplicates,return=representation',
          },
          body: JSON.stringify(candidates.slice(offset, offset + 100)),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok) {
        throw new ServiceUnavailableException(
          'Catalogue import stopped at row ' +
            (offset + 1) +
            '; Supabase returned ' +
            response.status,
        );
      }
      const returned: unknown = await response.json();
      if (!Array.isArray(returned)) {
        throw new ServiceUnavailableException(
          'Supabase returned an invalid import response',
        );
      }
      for (const item of returned) {
        const row =
          item && typeof item === 'object'
            ? (item as Record<string, unknown>)
            : undefined;
        if (typeof row?.id === 'string') insertedIds.push(row.id);
      }
      inserted += returned.length;
    }

    const reviewQueue = insertedIds.length
      ? await this.importer.importByIds(user, insertedIds, ip)
      : { read: 0, created: 0, refreshed: 0, preserved: 0 };
    const result = {
      rows: candidates.length,
      inserted,
      duplicatesSkipped: candidates.length - inserted,
      reviewQueue,
    };
    await this.audit.record({
      action: 'product.master_part_bulk_uploaded',
      entityType: 'MasterPartCandidateBatch',
      userId: user.id,
      ipAddress: ip,
      metadata: {
        rows: result.rows,
        inserted,
        duplicatesSkipped: result.duplicatesSkipped,
      },
    });
    return result;
  }
}
