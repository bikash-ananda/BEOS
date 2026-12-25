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
type CandidatePayload = {
  manufacturer: string;
  manufacturer_normalized: string;
  brand: string | null;
  mpn: string;
  mpn_normalized: string;
  model: string | null;
  name: string;
  description: string | null;
  category: string;
  product_type: string;
  image_url: string | null;
  image_source_name: string | null;
  image_source_url: string | null;
  datasheet_url: string | null;
  specifications: Record<string, unknown>;
  source_provider: string;
  source_record_id: string | null;
  source_url: string | null;
  licence_status: string;
  review_status: 'PENDING';
  review_notes: string;
};
type ExistingCandidate = {
  id: string;
  manufacturer: string;
  manufacturer_normalized: string;
  brand: string | null;
  mpn: string;
  mpn_normalized: string;
  model: string | null;
  name: string;
  description: string | null;
  category: string;
  product_type: string;
  image_url: string | null;
  image_source_name: string | null;
  image_source_url: string | null;
  datasheet_url: string | null;
  specifications: Record<string, unknown>;
  source_provider: string;
  source_record_id: string | null;
  source_url: string | null;
  licence_status: string;
  review_status: string;
};
type PendingPatch = { id: string; patch: Record<string, unknown> };

const EXISTING_CANDIDATE_SELECT = [
  'id',
  'manufacturer',
  'manufacturer_normalized',
  'brand',
  'mpn',
  'mpn_normalized',
  'model',
  'name',
  'description',
  'category',
  'product_type',
  'image_url',
  'image_source_name',
  'image_source_url',
  'datasheet_url',
  'specifications',
  'source_provider',
  'source_record_id',
  'source_url',
  'licence_status',
  'review_status',
].join(',');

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

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isExistingCandidate(value: unknown): value is ExistingCandidate {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.id === 'string' &&
    typeof row.manufacturer === 'string' &&
    typeof row.manufacturer_normalized === 'string' &&
    typeof row.mpn === 'string' &&
    typeof row.mpn_normalized === 'string' &&
    typeof row.name === 'string' &&
    typeof row.category === 'string' &&
    typeof row.product_type === 'string' &&
    typeof row.source_provider === 'string' &&
    typeof row.licence_status === 'string' &&
    typeof row.review_status === 'string' &&
    typeof row.specifications === 'object' &&
    row.specifications !== null &&
    !Array.isArray(row.specifications) &&
    isNullableString(row.brand) &&
    isNullableString(row.model) &&
    isNullableString(row.description) &&
    isNullableString(row.image_url) &&
    isNullableString(row.image_source_name) &&
    isNullableString(row.image_source_url) &&
    isNullableString(row.datasheet_url) &&
    isNullableString(row.source_record_id) &&
    isNullableString(row.source_url)
  );
}

function identityKey(manufacturer: string, mpn: string): string {
  return manufacturer + '\u0000' + mpn;
}

function safeImageLicenceStatus(
  imageUrl: string | null,
  requestedStatus: string,
): string {
  if (!imageUrl) return requestedStatus === 'APPROVED' ? 'UNKNOWN' : requestedStatus;
  if (requestedStatus === 'LINK_ONLY' || requestedStatus === 'RESTRICTED') {
    return requestedStatus;
  }
  return 'REVIEW_REQUIRED';
}

function buildPendingMerge(
  existing: ExistingCandidate,
  incoming: CandidatePayload,
): { patch: Record<string, unknown>; categoryConflict: boolean } {
  const patch: Record<string, unknown> = {};
  const legacySource = existing.source_provider.includes(
    'Digi-Key KiCad Library',
  );

  if (!existing.brand && incoming.brand) patch.brand = incoming.brand;
  if (!existing.model && incoming.model) patch.model = incoming.model;

  const genericName = existing.manufacturer + ' ' + existing.mpn;
  if (
    existing.name === genericName &&
    incoming.name !== existing.name &&
    incoming.name.length > existing.name.length
  ) {
    patch.name = incoming.name;
  }
  if (
    incoming.description &&
    incoming.description.length > (existing.description?.length ?? 0)
  ) {
    patch.description = incoming.description;
  }
  if (
    existing.product_type === 'Component' &&
    incoming.product_type !== 'Component'
  ) {
    patch.product_type = incoming.product_type;
  }

  const newSpecificationKeys = Object.keys(incoming.specifications).filter(
    (key) => !(key in existing.specifications),
  );
  if (newSpecificationKeys.length) {
    // Existing values win; new source keys are added without deleting old metadata.
    patch.specifications = {
      ...incoming.specifications,
      ...existing.specifications,
    };
  }

  if (legacySource && incoming.source_url) {
    patch.source_url = incoming.source_url;
    patch.source_provider = incoming.source_provider;
    if (incoming.source_record_id) {
      patch.source_record_id = incoming.source_record_id;
    }
    if (incoming.datasheet_url) {
      patch.datasheet_url = incoming.datasheet_url;
    }
  } else {
    if (!existing.source_url && incoming.source_url) {
      patch.source_url = incoming.source_url;
      patch.source_provider = incoming.source_provider;
    }
    if (!existing.source_record_id && incoming.source_record_id) {
      patch.source_record_id = incoming.source_record_id;
    }
    if (!existing.datasheet_url && incoming.datasheet_url) {
      patch.datasheet_url = incoming.datasheet_url;
    }
  }

  if (!existing.image_url && incoming.image_url) {
    patch.image_url = incoming.image_url;
    patch.image_source_name = incoming.image_source_name;
    patch.image_source_url = incoming.image_source_url;
    patch.licence_status = incoming.licence_status;
  } else if (existing.image_url && existing.image_url === incoming.image_url) {
    if (!existing.image_source_name && incoming.image_source_name) {
      patch.image_source_name = incoming.image_source_name;
    }
    if (!existing.image_source_url && incoming.image_source_url) {
      patch.image_source_url = incoming.image_source_url;
    }
    if (
      existing.licence_status === 'UNKNOWN' &&
      incoming.licence_status !== 'UNKNOWN'
    ) {
      patch.licence_status = incoming.licence_status;
    }
  }

  return {
    patch,
    categoryConflict: existing.category !== incoming.category,
  };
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

    const candidates: CandidatePayload[] = [];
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
      const identity = identityKey(manufacturerNormalized, mpnNormalized);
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
        licence_status: safeImageLicenceStatus(imageUrl, licenceStatus),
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

    const existingCandidates = await this.loadExistingCandidates(base, secret);
    const newCandidates: CandidatePayload[] = [];
    const patches: PendingPatch[] = [];
    const idsToImport: string[] = [];
    let enriched = 0;
    let unchanged = 0;
    let preserved = 0;
    let categoryConflicts = 0;

    for (const candidate of candidates) {
      const existing = existingCandidates.get(
        identityKey(
          candidate.manufacturer_normalized,
          candidate.mpn_normalized,
        ),
      );
      if (!existing) {
        newCandidates.push(candidate);
        continue;
      }
      if (existing.review_status !== 'PENDING') {
        preserved += 1;
        continue;
      }
      const merged = buildPendingMerge(existing, candidate);
      if (merged.categoryConflict) categoryConflicts += 1;
      if (Object.keys(merged.patch).length === 0) {
        unchanged += 1;
        idsToImport.push(existing.id);
        continue;
      }
      patches.push({ id: existing.id, patch: merged.patch });
    }

    for (let offset = 0; offset < patches.length; offset += 10) {
      const batch = patches.slice(offset, offset + 10);
      const results = await Promise.all(
        batch.map(async ({ id, patch }) => {
          const params = new URLSearchParams({
            id: 'eq.' + id,
            review_status: 'eq.PENDING',
          });
          const response = await fetch(
            base +
              '/rest/v1/mitra_catalogue_candidates?' +
              params.toString(),
            {
              method: 'PATCH',
              headers: {
                apikey: secret,
                authorization: 'Bearer ' + secret,
                'content-type': 'application/json',
                prefer: 'return=representation',
              },
              body: JSON.stringify(patch),
              signal: AbortSignal.timeout(20000),
            },
          );
          if (!response.ok) {
            throw new ServiceUnavailableException(
              'Catalogue enrichment failed for candidate ' + id,
            );
          }
          const returned: unknown = await response.json();
          if (!Array.isArray(returned)) {
            throw new ServiceUnavailableException(
              'Supabase returned an invalid enrichment response',
            );
          }
          return { id, updated: returned.length > 0 };
        }),
      );
      for (const result of results) {
        if (result.updated) {
          enriched += 1;
          idsToImport.push(result.id);
        } else {
          preserved += 1;
        }
      }
    }

    let inserted = 0;
    let duplicatesSkipped = 0;
    const insertedIds: string[] = [];
    for (let offset = 0; offset < newCandidates.length; offset += 100) {
      const batch = newCandidates.slice(offset, offset + 100);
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
          body: JSON.stringify(batch),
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
      duplicatesSkipped += batch.length - returned.length;
    }

    const reviewQueueIds = [...new Set([...idsToImport, ...insertedIds])];
    const reviewQueue = reviewQueueIds.length
      ? await this.importer.importByIds(user, reviewQueueIds, ip)
      : { read: 0, created: 0, refreshed: 0, preserved: 0 };
    const result = {
      rows: candidates.length,
      inserted,
      enriched,
      unchanged,
      preserved,
      categoryConflicts,
      duplicatesSkipped,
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
        enriched,
        unchanged,
        preserved,
        categoryConflicts,
        duplicatesSkipped,
      },
    });
    return result;
  }

  private async loadExistingCandidates(
    base: string,
    secret: string,
  ): Promise<Map<string, ExistingCandidate>> {
    const candidates = new Map<string, ExistingCandidate>();
    const pageSize = 1000;
    let offset = 0;
    while (true) {
      const params = new URLSearchParams({
        select: EXISTING_CANDIDATE_SELECT,
        order: 'id.asc',
        limit: String(pageSize),
        offset: String(offset),
      });
      const response = await fetch(
        base + '/rest/v1/mitra_catalogue_candidates?' + params.toString(),
        {
          headers: {
            apikey: secret,
            authorization: 'Bearer ' + secret,
          },
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok) {
        throw new ServiceUnavailableException(
          'Existing catalogue candidates could not be loaded. Apply the catalogue provenance migration before importing.',
        );
      }
      const page: unknown = await response.json();
      if (!Array.isArray(page) || !page.every(isExistingCandidate)) {
        throw new ServiceUnavailableException(
          'Supabase returned an invalid existing candidate page',
        );
      }
      for (const candidate of page) {
        candidates.set(
          identityKey(
            candidate.manufacturer_normalized,
            candidate.mpn_normalized,
          ),
          candidate,
        );
      }
      if (page.length < pageSize) break;
      offset += page.length;
      if (offset > 100_000) {
        throw new ServiceUnavailableException(
          'Existing catalogue candidate count exceeds the supported limit',
        );
      }
    }
    return candidates;
  }
}
