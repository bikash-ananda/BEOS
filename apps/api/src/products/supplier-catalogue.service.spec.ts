/* eslint-disable @typescript-eslint/require-await */
import { createHash } from 'node:crypto';
import { SupplierCatalogueService } from './supplier-catalogue.service';

describe('supplier catalogue lookups', () => {
  const originalFetch = global.fetch;
  const originalEnv = { ...process.env };

  beforeEach(() => {
    delete process.env.MOUSER_SEARCH_API_KEY;
    delete process.env.DIGIKEY_CLIENT_ID;
    delete process.env.DIGIKEY_CLIENT_SECRET;
    delete process.env.LCSC_API_KEY;
    delete process.env.LCSC_API_SECRET;
    delete process.env.LCSC_API_BASE_URL;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env = { ...originalEnv };
  });

  it('does not call providers whose credentials are not configured', async () => {
    const request = jest.fn();
    global.fetch = request as typeof fetch;
    const result = await new SupplierCatalogueService().lookup({ mpn: 'A-1' });

    expect(result.map(({ provider, status }) => [provider, status])).toEqual([
      ['mouser', 'not_configured'],
      ['digikey', 'not_configured'],
      ['lcsc', 'not_configured'],
    ]);
    expect(request).not.toHaveBeenCalled();
  });

  it('returns attributed Mouser supplier data and caches the live lookup', async () => {
    process.env.MOUSER_SEARCH_API_KEY = 'test-key';
    const request = jest.fn(async (url: string | URL | Request) => {
      void url;
      return new Response(
        JSON.stringify({
          SearchResults: {
            Parts: [
              {
                MouserPartNumber: 'M-100',
                Manufacturer: 'Example Devices',
                ManufacturerPartNumber: 'ABC-100',
                ProductDetailUrl:
                  'https://www.mouser.com/ProductDetail/Example/M-100',
                AvailabilityInStock: 'In Stock: 24',
                PriceBreaks: [{ Quantity: 1, Price: '$0.37', Currency: 'USD' }],
              },
            ],
          },
        }),
      );
    });
    global.fetch = request as typeof fetch;
    const service = new SupplierCatalogueService();

    const [first] = await service.lookup({
      provider: 'mouser',
      mpn: 'ABC-100',
    });
    const [second] = await service.lookup({
      provider: 'mouser',
      mpn: 'ABC-100',
    });

    expect(first).toMatchObject({
      status: 'ok',
      offers: [
        {
          provider: 'mouser',
          supplierPartNumber: 'M-100',
          manufacturer: 'Example Devices',
          mpn: 'ABC-100',
          currency: 'USD',
          supplierPrice: 0.37,
          supplierQuantityAvailable: 24,
        },
      ],
    });
    expect(first?.offers[0]?.priceVerifiedAt).toBe(first?.retrievedAt);
    expect(first?.offers[0]?.availabilityVerifiedAt).toBe(first?.retrievedAt);
    const [requestUrl, requestInit] = request.mock.calls[0] as unknown as [
      URL,
      RequestInit,
    ];
    expect(requestUrl.pathname).toBe('/api/v2/search/keyword');
    expect(requestInit.body).toBe(
      JSON.stringify({ SearchByKeywordRequest: { keyword: 'ABC-100' } }),
    );
    expect(second).toEqual(first);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('signs the LCSC request without placing its secret in the URL', async () => {
    process.env.LCSC_API_KEY = 'lcsc-public-id';
    process.env.LCSC_API_SECRET = 'private-test-secret';
    process.env.LCSC_API_BASE_URL = 'https://ips.lcsc.com';
    const request = jest.fn(async (url: string | URL | Request) => {
      void url;
      return new Response(
        JSON.stringify({
          data: {
            list: [
              {
                productCode: 'C12345',
                manufacturer: 'Example Devices',
                mpn: 'ABC-100',
                currency: 'USD',
                price: '0.42',
                stockQuantity: 80,
                productUrl: 'https://www.lcsc.com/product-detail/C12345.html',
              },
            ],
          },
        }),
      );
    });
    global.fetch = request as typeof fetch;

    const [result] = await new SupplierCatalogueService().lookup({
      provider: 'lcsc',
      mpn: 'ABC-100',
    });
    const requestUrl = request.mock.calls[0]?.[0] as unknown as URL;
    const parameters = requestUrl.searchParams;
    const expectedSignature = createHash('sha1')
      .update(
        `key=lcsc-public-id&nonce=${parameters.get('nonce')}&secret=private-test-secret&timestamp=${parameters.get('timestamp')}`,
      )
      .digest('hex');

    expect(result).toMatchObject({
      status: 'ok',
      offers: [
        {
          provider: 'lcsc',
          supplierPartNumber: 'C12345',
          currency: 'USD',
          supplierPrice: 0.42,
          supplierQuantityAvailable: 80,
        },
      ],
    });
    expect(parameters.get('signature')).toBe(expectedSignature);
    expect(requestUrl.href).not.toContain('private-test-secret');
  });

  it('returns safe supplier image and datasheet URLs for staff review', async () => {
    process.env.MOUSER_SEARCH_API_KEY = 'test-key';
    global.fetch = jest.fn(async () =>
      new Response(
        JSON.stringify({
          SearchResults: {
            Parts: [
              {
                MouserPartNumber: 'M-200',
                Manufacturer: 'Example Devices',
                ManufacturerPartNumber: 'ABC-200',
                ImagePath: 'https://images.example.com/abc-200.jpg',
                DataSheetLink: 'https://www.mouser.com/datasheet/abc-200.pdf',
                ProductDetailUrl:
                  'https://www.mouser.com/ProductDetail/Example/M-200',
              },
            ],
          },
        }),
      ),
    ) as typeof fetch;

    const [result] = await new SupplierCatalogueService().lookup({
      provider: 'mouser',
      mpn: 'ABC-200',
      manufacturer: 'Example Devices',
    });

    expect(result?.offers[0]).toMatchObject({
      imageUrl: 'https://images.example.com/abc-200.jpg',
      datasheetUrl: 'https://www.mouser.com/datasheet/abc-200.pdf',
    });
  });
});
