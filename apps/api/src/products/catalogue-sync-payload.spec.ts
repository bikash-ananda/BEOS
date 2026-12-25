/* eslint-disable @typescript-eslint/require-await */
import {
  cataloguePublishPayload,
  sendCatalogueChange,
} from './catalogue-sync-payload';

const candidate = {
  id: 'c1',
  manufacturer: 'Example',
  mpn: 'S-1',
  name: 'Sensor',
  description: null,
  category: 'Sensors',
  productType: 'Component',
  brand: null,
  model: null,
  imageUrl: null,
  imageSourceName: null,
  imageSourceUrl: null,
  datasheetUrl: 'https://example.com/sheet',
  specifications: { interface: 'I2C' },
  sourceProvider: 'Manufacturer',
  sourceUrl: 'https://example.com/part',
  licenceStatus: 'UNKNOWN',
  verificationStatus: 'LINKED',
  linkedProductId: 'p1',
};
const product = {
  id: 'p1',
  slug: 'sensor',
  manufacturer: 'Example',
  mpn: 'S-1',
  isActive: true,
  isPublished: true,
  imageUrl: null,
  imageSourceName: null,
  imageSourceUrl: null,
  imageSourceVerifiedAt: null,
};

describe('catalogue publication', () => {
  it('publishes reviewed metadata without copying operational prices or stock', () => {
    const payload = cataloguePublishPayload(
      candidate,
      product,
      new Date('2026-12-01'),
    );
    expect(payload).toMatchObject({
      beos_product_id: 'p1',
      mpn: 'S-1',
      is_published: true,
      unit_price: null,
      image_url: null,
      specifications: { interface: 'I2C' },
    });
    expect(payload).not.toHaveProperty('quantity');
  });

  it('rejects unlinked, mismatched and library-only candidates', () => {
    const now = new Date();
    expect(() =>
      cataloguePublishPayload(
        { ...candidate, verificationStatus: 'PENDING' },
        product,
        now,
      ),
    ).toThrow();
    expect(() =>
      cataloguePublishPayload(candidate, { ...product, mpn: 'S1' }, now),
    ).toThrow();
    expect(() =>
      cataloguePublishPayload(
        {
          ...candidate,
          specifications: { family: 'Sensors', footprint: 'Package' },
        },
        product,
        now,
      ),
    ).toThrow();
  });

  it('does not include images without matching recorded approval', () => {
    const payload = cataloguePublishPayload(
      { ...candidate, imageUrl: 'https://example.com/image' },
      { ...product, imageUrl: 'https://example.com/image' },
      new Date(),
    );
    expect(payload.image_url).toBeNull();
  });

  it('publishes an image only when its approved source matches the candidate', () => {
    const approvedCandidate = {
      ...candidate,
      imageUrl: 'https://assets.example.com/part.png',
      imageSourceName: 'Example manufacturer',
      imageSourceUrl: 'https://example.com/part',
      licenceStatus: 'APPROVED',
    };
    const approvedProduct = {
      ...product,
      imageUrl: approvedCandidate.imageUrl,
      imageSourceName: approvedCandidate.imageSourceName,
      imageSourceUrl: approvedCandidate.imageSourceUrl,
      imageSourceVerifiedAt: new Date('2026-12-20'),
    };
    expect(
      cataloguePublishPayload(
        approvedCandidate,
        approvedProduct,
        new Date(),
      ).image_url,
    ).toBe(approvedCandidate.imageUrl);
    expect(
      cataloguePublishPayload(
        approvedCandidate,
        { ...approvedProduct, imageSourceUrl: 'https://other.example.com' },
        new Date(),
      ).image_url,
    ).toBeNull();
  });

  it('sends idempotent publish and unpublish requests', async () => {
    const request = jest.fn(
      async (url: string | URL | Request, init?: RequestInit) => {
        void url;
        void init;
        return new Response(null, { status: 204 });
      },
    );
    const env = {
      SUPABASE_URL: 'https://example.com/',
      SUPABASE_SERVICE_ROLE_KEY: 'test',
    };
    await sendCatalogueChange(
      'PUBLISH',
      'p1',
      { slug: 'sensor' },
      env,
      request as typeof fetch,
    );
    await sendCatalogueChange(
      'UNPUBLISH',
      'p1',
      null,
      env,
      request as typeof fetch,
    );
    expect(request.mock.calls[0][0] as string).toContain(
      'on_conflict=beos_product_id',
    );
    expect(request.mock.calls[1][1]).toMatchObject({
      method: 'PATCH',
      body: JSON.stringify({ is_published: false }),
    });
  });
});
