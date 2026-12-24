/* eslint-disable @typescript-eslint/require-await */
import {
  catalogueIdentityMatches,
  catalogueReaderFromEnvironment,
  mergeCatalogueMetadata,
  PublicCatalogueReader,
  type CatalogueMetadata,
} from './public-catalogue-reader';

const metadata: CatalogueMetadata = {
  id: 'c1',
  beos_product_id: 'p1',
  slug: 'sensor',
  manufacturer: 'Example',
  brand: null,
  mpn: 'S-1',
  model: null,
  name: 'Sensor',
  description: 'Temperature sensor',
  category: 'Sensors',
  product_type: 'Component',
  image_url: null,
  image_source_name: null,
  image_licence_status: null,
  datasheet_url: null,
  specifications: { interface: 'I2C' },
  unit_price: null,
  currency: 'NPR',
  stock_status: 'out_of_stock',
  source_provider: 'KiCad',
  source_url: 'https://example.com/source',
  updated_at: '2026-12-01T00:00:00Z',
  verified_at: '2026-12-01T00:00:00Z',
};

describe('published catalogue reader', () => {
  it('requires matching operational manufacturer and MPN', () => {
    expect(
      catalogueIdentityMatches(
        { manufacturer: ' example ', mpn: 's -1' },
        metadata,
      ),
    ).toBe(true);
    expect(
      catalogueIdentityMatches(
        { manufacturer: 'Example', mpn: 'S1' },
        metadata,
      ),
    ).toBe(false);
    expect(
      catalogueIdentityMatches({ manufacturer: null, mpn: 'S-1' }, metadata),
    ).toBe(false);
  });

  it('does not activate until explicitly enabled', () => {
    expect(catalogueReaderFromEnvironment({})).toBeUndefined();
    expect(() =>
      catalogueReaderFromEnvironment({ MITRA_CATALOGUE_READ_ENABLED: 'true' }),
    ).toThrow('Enabled catalogue reads require');
  });

  it('reads every page and shares the cached result', async () => {
    const request = jest.fn(async (url: string | URL | Request) => {
      const offset = new URL(url as string).searchParams.get('offset');
      return new Response(JSON.stringify(offset === '0' ? [metadata] : []));
    });
    const reader = new PublicCatalogueReader(
      { url: 'https://example.com/', key: 'test' },
      request as typeof fetch,
    );
    const [first, second] = await Promise.all([
      reader.published(),
      reader.published(),
    ]);
    expect(first).toEqual([metadata]);
    expect(second).toEqual(first);
    expect(request).toHaveBeenCalledTimes(2);
    const url = new URL(request.mock.calls[0][0] as string);
    expect(url.searchParams.get('is_published')).toBe('eq.true');
    await reader.published();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('retries after a failed load and rejects incomplete pages', async () => {
    const request = jest
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify([{ slug: 'incomplete' }])),
      );
    const reader = new PublicCatalogueReader(
      { url: 'https://example.com', key: 'test' },
      request as typeof fetch,
    );
    await expect(reader.published()).rejects.toThrow('could not be loaded');
    await expect(reader.published()).rejects.toThrow('incomplete record');
  });

  it('keeps operational identity, price and stock when applying metadata', () => {
    const product = {
      id: 'p1',
      sku: 'SKU1',
      slug: 'old-slug',
      updatedAt: new Date('2026-11-01'),
      name: 'Old name',
      unitPrice: '120',
      currency: 'NPR',
      stockStatus: 'in_stock',
    };
    expect(mergeCatalogueMetadata(product, metadata)).toMatchObject({
      id: 'p1',
      sku: 'SKU1',
      slug: 'sensor',
      documentsSlug: 'old-slug',
      name: 'Sensor',
      unitPrice: '120',
      currency: 'NPR',
      stockStatus: 'in_stock',
      specifications: { interface: 'I2C' },
    });
  });
});
