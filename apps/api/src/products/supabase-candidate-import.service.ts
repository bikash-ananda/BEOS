import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/auth-user';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../prisma/prisma.service';

type SupabaseCandidate = {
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
  datasheet_url: string | null;
  specifications: Record<string, unknown>;
  source_provider: string;
  source_record_id: string | null;
  source_url: string;
  licence_status: string;
  review_status: string;
};

const select = [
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
  'datasheet_url',
  'specifications',
  'source_provider',
  'source_record_id',
  'source_url',
  'licence_status',
  'review_status',
].join(',');

function isCandidate(value: unknown): value is SupabaseCandidate {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row.manufacturer === 'string' &&
    typeof row.manufacturer_normalized === 'string' &&
    typeof row.mpn === 'string' &&
    typeof row.mpn_normalized === 'string' &&
    typeof row.name === 'string' &&
    typeof row.category === 'string' &&
    typeof row.product_type === 'string' &&
    typeof row.source_provider === 'string' &&
    typeof row.source_url === 'string' &&
    typeof row.licence_status === 'string' &&
    row.review_status === 'PENDING' &&
    typeof row.specifications === 'object' &&
    row.specifications !== null &&
    !Array.isArray(row.specifications) &&
    (row.brand === null || typeof row.brand === 'string') &&
    (row.model === null || typeof row.model === 'string') &&
    (row.description === null || typeof row.description === 'string') &&
    (row.image_url === null || typeof row.image_url === 'string') &&
    (row.datasheet_url === null || typeof row.datasheet_url === 'string') &&
    (row.source_record_id === null || typeof row.source_record_id === 'string')
  );
}

@Injectable()
export class SupabaseCandidateImportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async importPending(user: AuthenticatedUser, ip?: string) {
    const base = process.env.SUPABASE_URL?.replace(/\/$/, '');
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!base || !key) {
      throw new ServiceUnavailableException(
        'Supabase candidate import is not configured on the server',
      );
    }

    let read = 0;
    let created = 0;
    let refreshed = 0;
    let preserved = 0;
    const pageSize = 250;
    while (true) {
      const params = new URLSearchParams({
        select,
        review_status: 'eq.PENDING',
        order: 'id.asc',
        limit: String(pageSize),
        offset: String(read),
      });
      const response = await fetch(
        `${base}/rest/v1/mitra_catalogue_candidates?${params}`,
        {
          headers: {
            apikey: key,
            authorization: `Bearer ${key}`,
          },
          signal: AbortSignal.timeout(15_000),
        },
      );
      if (!response.ok) {
        throw new ServiceUnavailableException(
          'Supabase pending candidates could not be loaded',
        );
      }
      const page: unknown = await response.json();
      if (!Array.isArray(page) || !page.every(isCandidate)) {
        throw new ServiceUnavailableException(
          'Supabase returned an invalid candidate page',
        );
      }
      if (page.length === 0) break;

      for (const row of page) {
        const unique = {
          manufacturerNormalized_mpnNormalized: {
            manufacturerNormalized: row.manufacturer_normalized,
            mpnNormalized: row.mpn_normalized,
          },
        };
        const existing = await this.prisma.masterPartCandidate.findUnique({
          where: unique,
          select: { id: true, verificationStatus: true },
        });
        if (existing && existing.verificationStatus !== 'PENDING') {
          preserved += 1;
          continue;
        }

        const data = {
          manufacturer: row.manufacturer,
          manufacturerNormalized: row.manufacturer_normalized,
          brand: row.brand,
          mpn: row.mpn,
          mpnNormalized: row.mpn_normalized,
          model: row.model,
          name: row.name,
          description: row.description,
          category: row.category,
          productType: row.product_type,
          imageUrl: row.image_url,
          datasheetUrl: row.datasheet_url,
          specifications: row.specifications as Prisma.InputJsonObject,
          sourceProvider: row.source_provider,
          sourceRecordId: row.source_record_id,
          sourceUrl: row.source_url,
          licenceStatus: row.licence_status,
          verificationStatus: 'PENDING' as const,
        };
        if (!existing) {
          await this.prisma.masterPartCandidate.create({ data });
          created += 1;
        } else {
          await this.prisma.masterPartCandidate.update({
            where: { id: existing.id },
            data,
          });
          refreshed += 1;
        }
      }
      read += page.length;
      if (page.length < pageSize) break;
      if (read > 100_000) {
        throw new ServiceUnavailableException(
          'Supabase pending candidate count exceeds the supported limit',
        );
      }
    }

    const result = { read, created, refreshed, preserved };
    await this.audit.record({
      action: 'product.master_part_supabase_imported',
      entityType: 'MasterPartCandidateBatch',
      userId: user.id,
      ipAddress: ip,
      metadata: result,
    });
    return result;
  }
}
