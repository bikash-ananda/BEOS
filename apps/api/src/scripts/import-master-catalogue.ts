import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Prisma, PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';
import {
  normalizePartIdentity,
  summarizeCatalogueSource,
} from './catalogue-source';

type CatalogueRow = Record<string, unknown>;

type Candidate = {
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
  review_status: 'PENDING';
  review_notes: string;
};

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

function pick(row: CatalogueRow, ...keys: string[]) {
  for (const key of keys) {
    const value = clean(row[key]);
    if (value !== undefined) return value;
  }
  return undefined;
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

function parseSpecifications(value: unknown, rowNumber: number) {
  if (value === undefined || value === null || value === '') return {};
  let parsed: unknown = value;
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value);
    } catch (error) {
      throw new Error(
        `Row ${rowNumber}: specifications must be valid JSON (${error instanceof Error ? error.message : 'invalid JSON'})`,
      );
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Row ${rowNumber}: specifications must be a JSON object`);
  }
  return parsed as Record<string, unknown>;
}

function parseRow(raw: CatalogueRow, rowNumber: number): Candidate {
  const manufacturer = pick(raw, 'manufacturer');
  const mpn = pick(raw, 'mpn');
  const name = pick(raw, 'name');
  const category = pick(raw, 'category');
  const sourceProvider = pick(raw, 'sourceProvider', 'source_provider');
  const sourceUrl = pick(raw, 'sourceUrl', 'source_url');
  if (
    !manufacturer ||
    !mpn ||
    !name ||
    !category ||
    !sourceProvider ||
    !sourceUrl
  ) {
    throw new Error(
      `Row ${rowNumber}: manufacturer, mpn, name, category, sourceProvider and sourceUrl are required`,
    );
  }

  const imageUrl = pick(raw, 'imageUrl', 'image_url');
  const datasheetUrl = pick(raw, 'datasheetUrl', 'datasheet_url');
  httpsUrl(imageUrl, 'imageUrl', rowNumber);
  httpsUrl(datasheetUrl, 'datasheetUrl', rowNumber);
  httpsUrl(sourceUrl, 'sourceUrl', rowNumber);

  const suppliedLicence = pick(raw, 'licenceStatus', 'licence_status');
  const licenceStatus = suppliedLicence || 'UNKNOWN';
  if (
    !['UNKNOWN', 'LINK_ONLY', 'APPROVED', 'RESTRICTED'].includes(licenceStatus)
  ) {
    throw new Error(`Row ${rowNumber}: invalid licenceStatus`);
  }

  const manufacturerNormalized =
    pick(raw, 'manufacturer_normalized', 'manufacturerNormalized') ||
    normalizePartIdentity(manufacturer);
  const mpnNormalized =
    pick(raw, 'mpn_normalized', 'mpnNormalized') || normalizePartIdentity(mpn);
  const specifications = parseSpecifications(
    raw.specificationsJson ?? raw.specifications_json ?? raw.specifications,
    rowNumber,
  );

  return {
    manufacturer,
    manufacturer_normalized: manufacturerNormalized,
    brand: pick(raw, 'brand') ?? null,
    mpn,
    mpn_normalized: mpnNormalized,
    model: pick(raw, 'model') ?? null,
    name,
    description: pick(raw, 'description') ?? null,
    category,
    product_type: pick(raw, 'productType', 'product_type') || 'Component',
    image_url: imageUrl ?? null,
    datasheet_url: datasheetUrl ?? null,
    specifications,
    source_provider: sourceProvider,
    source_record_id: pick(raw, 'sourceRecordId', 'source_record_id') ?? null,
    source_url: sourceUrl,
    licence_status: licenceStatus,
    review_status: 'PENDING',
    review_notes:
      'Imported as a pending candidate. Verify current manufacturer identity, exact MPN, complete technical specifications, datasheet provenance, image rights and current price before publication.',
  };
}

async function main() {
  const file = process.argv[2];
  if (!file) {
    throw new Error(
      'Usage: pnpm --filter api catalogue:import -- <catalogue.csv|xlsx> [--apply] [--supabase-only]',
    );
  }

  const apply = process.argv.includes('--apply');
  const supabaseOnly = process.argv.includes('--supabase-only');
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (apply && (!supabaseUrl || !serviceRoleKey)) {
    throw new Error(
      'Applying imports requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY',
    );
  }
  if (apply && !supabaseOnly && !process.env.DATABASE_URL) {
    throw new Error(
      'Mirroring to the BEOS review queue requires DATABASE_URL; use --supabase-only to skip it',
    );
  }

  const workbook = XLSX.read(await readFile(resolve(file)), {
    type: 'buffer',
    cellDates: false,
    raw: true,
  });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  if (!firstSheet) throw new Error('The workbook has no sheets');
  const rawRows = XLSX.utils.sheet_to_json<CatalogueRow>(firstSheet, {
    defval: '',
    raw: false,
  });
  if (rawRows.length === 0) throw new Error('The catalogue file has no rows');

  const sourceReport = summarizeCatalogueSource(rawRows);
  if (sourceReport.rowsWithIssues) {
    const examples = sourceReport.issues
      .slice(0, 20)
      .map((issue) => `Row ${issue.row}: ${issue.reasons.join(', ')}`)
      .join('; ');
    throw new Error(
      `Source has ${sourceReport.rowsWithIssues} rows with issues. ${examples}`,
    );
  }

  const seen = new Set<string>();
  const candidates = rawRows.map((row, index) => {
    const candidate = parseRow(row, index + 2);
    const key = `${candidate.manufacturer_normalized}:${candidate.mpn_normalized}`;
    if (seen.has(key)) {
      throw new Error(
        `Row ${index + 2}: duplicate manufacturer + MPN in this file`,
      );
    }
    seen.add(key);
    return candidate;
  });

  process.stdout.write(
    `Validated ${candidates.length} unique manufacturer/MPN candidates. Mode: ${apply ? 'APPLY' : 'DRY RUN'}; Supabase-only: ${supabaseOnly}.\n`,
  );
  if (!apply) {
    process.stdout.write(
      'No API requests were sent. Add --apply to import pending review candidates.\n',
    );
    return;
  }

  const prisma = !supabaseOnly ? new PrismaClient() : null;
  let imported = 0;
  let mirrored = 0;
  try {
    for (let offset = 0; offset < candidates.length; offset += 100) {
      const batch = candidates.slice(offset, offset + 100);
      const response = await fetch(
        `${supabaseUrl}/rest/v1/mitra_catalogue_candidates?on_conflict=manufacturer_normalized,mpn_normalized`,
        {
          method: 'POST',
          headers: {
            apikey: serviceRoleKey!,
            authorization: `Bearer ${serviceRoleKey!}`,
            'content-type': 'application/json',
            prefer: 'resolution=ignore-duplicates,return=representation',
          },
          body: JSON.stringify(batch),
        },
      );
      if (!response.ok) {
        const detail = await response.text();
        throw new Error(
          `Import stopped after ${offset}/${candidates.length}; API returned ${response.status}: ${detail.slice(0, 500)}`,
        );
      }
      const inserted = (await response.json()) as Array<{ id: string }>;
      imported += inserted.length;

      if (prisma) {
        for (const candidate of batch) {
          const unique = {
            manufacturerNormalized_mpnNormalized: {
              manufacturerNormalized: candidate.manufacturer_normalized,
              mpnNormalized: candidate.mpn_normalized,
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
                manufacturerNormalized: candidate.manufacturer_normalized,
                brand: candidate.brand,
                mpn: candidate.mpn,
                mpnNormalized: candidate.mpn_normalized,
                model: candidate.model,
                name: candidate.name,
                description: candidate.description,
                category: candidate.category,
                productType: candidate.product_type,
                imageUrl: candidate.image_url,
                datasheetUrl: candidate.datasheet_url,
                specifications:
                  candidate.specifications as Prisma.InputJsonObject,
                sourceProvider: candidate.source_provider,
                sourceRecordId: candidate.source_record_id,
                sourceUrl: candidate.source_url,
                licenceStatus: candidate.licence_status,
                verificationStatus: 'PENDING',
              },
            });
            mirrored += 1;
          } else if (existing.verificationStatus === 'PENDING') {
            await prisma.masterPartCandidate.update({
              where: { id: existing.id },
              data: {
                brand: candidate.brand,
                model: candidate.model,
                name: candidate.name,
                description: candidate.description,
                category: candidate.category,
                productType: candidate.product_type,
                imageUrl: candidate.image_url,
                datasheetUrl: candidate.datasheet_url,
                specifications:
                  candidate.specifications as Prisma.InputJsonObject,
                sourceProvider: candidate.source_provider,
                sourceRecordId: candidate.source_record_id,
                sourceUrl: candidate.source_url,
                licenceStatus: candidate.licence_status,
              },
            });
            mirrored += 1;
          }
        }
      }
      process.stdout.write(
        `Processed ${Math.min(offset + batch.length, candidates.length)}/${candidates.length}; newly inserted in Supabase: ${imported}.\n`,
      );
    }

    process.stdout.write(
      `Completed: ${imported} new pending candidates stored in Supabase.${prisma ? ` ${mirrored} pending records mirrored to the BEOS review queue; existing review decisions were preserved.` : ''} Nothing was auto-published.\n`,
    );
  } finally {
    await prisma?.$disconnect();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
