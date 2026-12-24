import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Prisma, PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';

type CatalogueRow = {
  manufacturer?: string;
  brand?: string;
  mpn?: string;
  model?: string;
  name?: string;
  description?: string;
  category?: string;
  productType?: string;
  imageUrl?: string;
  datasheetUrl?: string;
  specificationsJson?: string;
  sourceProvider?: string;
  sourceRecordId?: string;
  sourceUrl?: string;
  licenceStatus?: string;
};

const required = [
  'manufacturer',
  'mpn',
  'name',
  'category',
  'imageUrl',
  'sourceProvider',
  'sourceUrl',
] as const;

function clean(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (
    typeof value !== 'string' &&
    typeof value !== 'number' &&
    typeof value !== 'boolean'
  ) {
    throw new Error(
      'Catalogue cells must contain scalar text or numeric values',
    );
  }
  const result = String(value).trim();
  return result.length ? result : undefined;
}

function httpsUrl(value: string | undefined, field: string, row: number) {
  if (!value) return;
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Row ${row}: ${field} is not a valid URL`);
  }
  if (parsed.protocol !== 'https:') {
    throw new Error(`Row ${row}: ${field} must use HTTPS`);
  }
}

function parseRow(raw: CatalogueRow, rowNumber: number) {
  const row = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key.trim(), clean(value)]),
  ) as CatalogueRow;
  for (const field of required) {
    if (!row[field]) throw new Error(`Row ${rowNumber}: missing ${field}`);
  }
  httpsUrl(row.imageUrl, 'imageUrl', rowNumber);
  httpsUrl(row.sourceUrl, 'sourceUrl', rowNumber);
  httpsUrl(row.datasheetUrl, 'datasheetUrl', rowNumber);

  let specifications: Record<string, unknown> | undefined;
  if (row.specificationsJson) {
    try {
      const parsed: unknown = JSON.parse(row.specificationsJson);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('must be a JSON object');
      }
      specifications = parsed as Record<string, unknown>;
    } catch (error) {
      throw new Error(
        `Row ${rowNumber}: specificationsJson must be a JSON object (${error instanceof Error ? error.message : 'invalid JSON'})`,
      );
    }
  }

  const licenceStatus = row.licenceStatus || 'UNKNOWN';
  if (
    !['UNKNOWN', 'LINK_ONLY', 'APPROVED', 'RESTRICTED'].includes(licenceStatus)
  ) {
    throw new Error(`Row ${rowNumber}: invalid licenceStatus`);
  }

  return {
    manufacturer: row.manufacturer!,
    ...(row.brand ? { brand: row.brand } : {}),
    mpn: row.mpn!,
    ...(row.model ? { model: row.model } : {}),
    name: row.name!,
    ...(row.description ? { description: row.description } : {}),
    category: row.category!,
    ...(row.productType ? { productType: row.productType } : {}),
    imageUrl: row.imageUrl!,
    ...(row.datasheetUrl ? { datasheetUrl: row.datasheetUrl } : {}),
    ...(specifications ? { specifications } : {}),
    sourceProvider: row.sourceProvider!,
    ...(row.sourceRecordId ? { sourceRecordId: row.sourceRecordId } : {}),
    sourceUrl: row.sourceUrl!,
    licenceStatus,
  };
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    throw new Error(
      'Usage: pnpm --filter api catalogue:import -- <catalogue.csv|xlsx> [--apply]',
    );
  }
  const apply = process.argv.includes('--apply');
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (apply && (!supabaseUrl || !serviceRoleKey)) {
    throw new Error(
      'Applying imports requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY',
    );
  }

  const workbook = XLSX.read(await readFile(resolve(file)), {
    type: 'buffer',
    cellDates: false,
  });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) throw new Error('The workbook has no sheets');
  const rawRows = XLSX.utils.sheet_to_json<CatalogueRow>(firstSheet, {
    defval: '',
    raw: false,
  });
  if (rawRows.length === 0) throw new Error('The catalogue file has no rows');

  const seen = new Set<string>();
  const candidates = rawRows.map((row, index) => {
    const candidate = parseRow(row, index + 2);
    const key = `${candidate.manufacturer.toUpperCase().replace(/\s+/g, '')}:${candidate.mpn.toUpperCase().replace(/\s+/g, '')}`;
    if (seen.has(key)) {
      throw new Error(
        `Row ${index + 2}: duplicate manufacturer + MPN in this file`,
      );
    }
    seen.add(key);
    return candidate;
  });

  process.stdout.write(
    `Validated ${candidates.length} unique manufacturer/MPN candidates. Mode: ${apply ? 'APPLY' : 'DRY RUN'}.\n`,
  );
  if (!apply) {
    process.stdout.write(
      'No API requests were sent. Add --apply to import pending review candidates.\n',
    );
    return;
  }

  if (!process.env.DATABASE_URL) {
    throw new Error(
      'Applying imports requires DATABASE_URL to sync the staff review queue',
    );
  }
  const prisma = new PrismaClient();
  let imported = 0;
  let mirrored = 0;
  try {
    for (const candidate of candidates) {
      const manufacturerNormalized = candidate.manufacturer
        .toUpperCase()
        .replace(/\s+/g, '');
      const mpnNormalized = candidate.mpn
        .toUpperCase()
        .replace(/\s+/g, '');
      const record = {
        manufacturer: candidate.manufacturer,
        manufacturer_normalized: manufacturerNormalized,
        brand: candidate.brand ?? null,
        mpn: candidate.mpn,
        mpn_normalized: mpnNormalized,
        model: candidate.model ?? null,
        name: candidate.name,
        description: candidate.description ?? null,
        category: candidate.category,
        product_type: candidate.productType ?? 'Component',
        image_url: candidate.imageUrl,
        datasheet_url: candidate.datasheetUrl ?? null,
        specifications: candidate.specifications ?? {},
        source_provider: candidate.sourceProvider,
        source_record_id: candidate.sourceRecordId ?? null,
        source_url: candidate.sourceUrl,
        licence_status: candidate.licenceStatus,
        review_status: 'PENDING',
      };
      const response = await fetch(
        `${supabaseUrl}/rest/v1/mitra_catalogue_candidates?on_conflict=manufacturer_normalized,mpn_normalized`,
        {
          method: 'POST',
          headers: {
            apikey: serviceRoleKey!,
            authorization: `Bearer ${serviceRoleKey!}`,
            'content-type': 'application/json',
            prefer: 'resolution=ignore-duplicates,return=minimal',
          },
          body: JSON.stringify(record),
        },
      );
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(
          `Import stopped after ${imported}/${candidates.length}; API returned ${response.status}: ${detail.slice(0, 500)}`,
        );
      }
      imported += 1;
      const unique = {
        manufacturerNormalized_mpnNormalized: {
          manufacturerNormalized,
          mpnNormalized,
        },
      };
      const existing = await prisma.masterPartCandidate.findUnique({
        where: unique,
        select: { id: true, verificationStatus: true },
      });
      if (!existing) {
        await prisma.masterPartCandidate.create({
          data: {
            manufacturer: candidate.manufacturer,
            manufacturerNormalized,
            brand: candidate.brand ?? null,
            mpn: candidate.mpn,
            mpnNormalized,
            model: candidate.model ?? null,
            name: candidate.name,
            description: candidate.description ?? null,
            category: candidate.category,
            productType: candidate.productType ?? 'Component',
            imageUrl: candidate.imageUrl,
            datasheetUrl: candidate.datasheetUrl ?? null,
            specifications: (candidate.specifications ??
              {}) as Prisma.InputJsonObject,
            sourceProvider: candidate.sourceProvider,
            sourceRecordId: candidate.sourceRecordId ?? null,
            sourceUrl: candidate.sourceUrl,
            licenceStatus: candidate.licenceStatus ?? 'UNKNOWN',
            verificationStatus: 'PENDING',
          },
        });
        mirrored += 1;
      } else if (existing.verificationStatus === 'PENDING') {
        await prisma.masterPartCandidate.update({
          where: { id: existing.id },
          data: {
            brand: candidate.brand ?? null,
            model: candidate.model ?? null,
            name: candidate.name,
            description: candidate.description ?? null,
            category: candidate.category,
            productType: candidate.productType ?? 'Component',
            imageUrl: candidate.imageUrl,
            datasheetUrl: candidate.datasheetUrl ?? null,
            specifications: (candidate.specifications ??
              {}) as Prisma.InputJsonObject,
            sourceProvider: candidate.sourceProvider,
            sourceRecordId: candidate.sourceRecordId ?? null,
            sourceUrl: candidate.sourceUrl,
            licenceStatus: candidate.licenceStatus ?? 'UNKNOWN',
          },
        });
        mirrored += 1;
      }
      if (imported % 25 === 0 || imported === candidates.length) {
        process.stdout.write(
          `Imported ${imported}/${candidates.length} pending candidates\n`,
        );
      }
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 150));
    }
    process.stdout.write(
      `Completed: ${imported} candidates stored in Supabase; ${mirrored} pending records mirrored to the staff review queue. Existing VERIFIED, REJECTED and LINKED decisions were preserved. Nothing was auto-published.\n`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
