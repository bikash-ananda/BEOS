import {
  localizedPublicCategories,
  publicProductOrder,
  publicProductSearch,
} from './public-product-search';

describe('public product search', () => {
  it('includes manufacturer and MPN alongside the existing search fields', () => {
    const search = publicProductSearch('ABC-123');
    const contains = { contains: 'ABC-123', mode: 'insensitive' };
    expect(search.OR).toEqual(
      expect.arrayContaining([
        { manufacturer: contains },
        { mpn: contains },
        { sku: contains },
        { name: contains },
        { category: contains },
        { model: contains },
      ]),
    );
  });

  it('uses a stable tie breaker for every ordering', () => {
    expect(publicProductOrder()).toEqual([
      { updatedAt: 'desc' },
      { id: 'asc' },
    ]);
    expect(publicProductOrder('name_asc')).toEqual([
      { name: 'asc' },
      { id: 'asc' },
    ]);
    expect(publicProductOrder('name_desc')).toEqual([
      { name: 'desc' },
      { id: 'asc' },
    ]);
  });

  it('lists distinct localized categories with an English fallback', () => {
    const rows = [
      { category: 'Sensors', categoryNe: 'सेन्सर' },
      { category: 'Boards', categoryNe: null },
      { category: 'Sensors', categoryNe: 'सेन्सर' },
    ];
    expect(localizedPublicCategories(rows, 'en')).toEqual([
      'Boards',
      'Sensors',
    ]);
    expect(localizedPublicCategories(rows, 'ne')).toEqual(
      expect.arrayContaining(['Boards', 'सेन्सर']),
    );
    expect(localizedPublicCategories(rows, 'ne')).toHaveLength(2);
  });
});
