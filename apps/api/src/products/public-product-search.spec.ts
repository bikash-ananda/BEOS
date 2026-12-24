import { publicProductSearch } from './public-product-search';

describe('public product search', () => {
  it('includes manufacturer and MPN alongside the existing search fields', () => {
    const search = publicProductSearch('ABC-123');
    const contains = { contains: 'ABC-123', mode: 'insensitive' };
    expect(search.OR).toEqual(expect.arrayContaining([
      { manufacturer: contains },
      { mpn: contains },
      { sku: contains },
      { name: contains },
      { category: contains },
      { model: contains },
    ]));
  });
});
