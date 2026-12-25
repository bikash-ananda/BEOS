import {
  normalizePartIdentity,
  summarizeCatalogueSource,
} from './catalogue-source';

describe('catalogue source inventory', () => {
  const row = {
    manufacturer: 'Example',
    mpn: 'AB-12',
    name: 'Example AB-12',
    category: 'Sensors',
    specifications: '{"interface":"I2C"}',
  };

  it('normalizes spacing and Unicode while preserving MPN punctuation', () => {
    expect(normalizePartIdentity(' ａｂ -12 ')).toBe('AB-12');
    expect(normalizePartIdentity('AB12')).not.toBe(
      normalizePartIdentity('AB-12'),
    );
  });

  it('counts duplicates without treating references as verification', () => {
    const report = summarizeCatalogueSource([
      { ...row, datasheet_url: 'https://example.com/sheet' },
      { ...row, manufacturer: ' EXAMPLE ', mpn: 'ab -12' },
      { ...row, mpn: 'AB12', image_url: 'https://example.com/image' },
    ]);
    expect(report).toMatchObject({
      rows: 3,
      uniqueIdentities: 2,
      duplicateRows: 1,
      rowsWithIssues: 1,
      datasheetReferences: 1,
      imageReferences: 1,
      categories: { Sensors: 3 },
      licenceStatuses: { UNKNOWN: 3 },
    });
    expect(report.issues).toEqual([
      { row: 3, reasons: ['Duplicate manufacturer/MPN'] },
    ]);
  });

  it('reports missing fields, inconsistent keys and malformed specifications', () => {
    const report = summarizeCatalogueSource([
      { ...row, mpn_normalized: 'OTHER', specifications: '[]' },
      { ...row, manufacturer: '', specifications: '{' },
    ]);
    expect(report.issues).toEqual([
      {
        row: 2,
        reasons: [
          'MPN normalization differs',
          'Specifications must be an object',
        ],
      },
      {
        row: 3,
        reasons: ['Missing manufacturer', 'Invalid specifications JSON'],
      },
    ]);
  });
  it('accepts the four essential fields without inventing source provenance', () => {
    const report = summarizeCatalogueSource([
      {
        manufacturer: 'Example',
        mpn: 'AB-12',
        name: 'Example AB-12',
        category: 'Sensors',
      },
    ]);
    expect(report.rowsWithIssues).toBe(0);
    expect(report.uniqueIdentities).toBe(1);
  });
});
