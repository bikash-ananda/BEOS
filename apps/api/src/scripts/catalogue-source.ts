export type SourceRow = Record<string, unknown>;

export function normalizePartIdentity(value: string): string {
  return value
    .normalize('NFKC')
    .toUpperCase()
    .replace(/[\s\u200B-\u200D]+/g, '');
}

function text(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value).trim()
    : '';
}

function field(row: SourceRow, ...names: string[]): string {
  for (const name of names) {
    const value = text(row[name]);
    if (value) return value;
  }
  return '';
}

export function summarizeCatalogueSource(rows: SourceRow[]) {
  const identities = new Set<string>();
  const manufacturers = new Set<string>();
  const categories = Object.create(null) as Record<string, number>;
  const licenceStatuses = Object.create(null) as Record<string, number>;
  const issues: { row: number; reasons: string[] }[] = [];
  let duplicates = 0;
  let datasheetReferences = 0;
  let imageReferences = 0;

  rows.forEach((row, index) => {
    const manufacturer = field(row, 'manufacturer');
    const mpn = field(row, 'mpn');
    const category = field(row, 'category');
    const reasons: string[] = [];
    const required = {
      manufacturer,
      mpn,
      name: field(row, 'name'),
      category,
      sourceProvider: field(row, 'sourceProvider', 'source_provider'),
      sourceUrl: field(row, 'sourceUrl', 'source_url'),
    };
    for (const [name, value] of Object.entries(required)) {
      if (!value) reasons.push(`Missing ${name}`);
    }
    if (manufacturer) manufacturers.add(normalizePartIdentity(manufacturer));
    if (manufacturer && mpn) {
      const key = JSON.stringify([
        normalizePartIdentity(manufacturer),
        normalizePartIdentity(mpn),
      ]);
      if (identities.has(key)) {
        duplicates++;
        reasons.push('Duplicate manufacturer/MPN');
      }
      identities.add(key);
      const suppliedManufacturer = field(
        row,
        'manufacturer_normalized',
        'manufacturerNormalized',
      );
      const suppliedMpn = field(row, 'mpn_normalized', 'mpnNormalized');
      if (
        suppliedManufacturer &&
        suppliedManufacturer !== normalizePartIdentity(manufacturer)
      ) {
        reasons.push('Manufacturer normalization differs');
      }
      if (suppliedMpn && suppliedMpn !== normalizePartIdentity(mpn)) {
        reasons.push('MPN normalization differs');
      }
    }
    const specifications =
      row.specificationsJson ?? row.specifications_json ?? row.specifications;
    if (
      specifications !== undefined &&
      specifications !== null &&
      specifications !== ''
    ) {
      try {
        const parsed: unknown =
          typeof specifications === 'string'
            ? JSON.parse(specifications)
            : specifications;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reasons.push('Specifications must be an object');
        }
      } catch {
        reasons.push('Invalid specifications JSON');
      }
    }
    if (category) categories[category] = (categories[category] ?? 0) + 1;
    const licence = field(row, 'licenceStatus', 'licence_status') || 'UNKNOWN';
    licenceStatuses[licence] = (licenceStatuses[licence] ?? 0) + 1;
    if (field(row, 'datasheetUrl', 'datasheet_url')) datasheetReferences++;
    if (field(row, 'imageUrl', 'image_url')) imageReferences++;
    if (reasons.length) issues.push({ row: index + 2, reasons });
  });
  return {
    rows: rows.length,
    uniqueIdentities: identities.size,
    manufacturers: manufacturers.size,
    duplicateRows: duplicates,
    rowsWithIssues: issues.length,
    datasheetReferences,
    imageReferences,
    categories,
    licenceStatuses,
    issues,
  };
}
