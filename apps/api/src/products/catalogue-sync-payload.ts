export type PublishCandidate = {
  id: string;
  manufacturer: string;
  mpn: string;
  name: string;
  description: string | null;
  category: string;
  productType: string;
  brand: string | null;
  model: string | null;
  imageUrl: string | null;
  imageSourceName: string | null;
  imageSourceUrl: string | null;
  datasheetUrl: string | null;
  specifications: unknown;
  sourceProvider: string;
  sourceUrl: string | null;
  licenceStatus: string;
  verificationStatus: string;
  linkedProductId: string | null;
};

export type PublishProduct = {
  id: string;
  slug: string | null;
  manufacturer: string | null;
  mpn: string | null;
  isActive: boolean;
  isPublished: boolean;
  imageUrl: string | null;
  imageSourceName: string | null;
  imageSourceUrl: string | null;
  imageSourceVerifiedAt: Date | null;
};

export function cataloguePublishPayload(
  candidate: PublishCandidate,
  product: PublishProduct,
  now: Date,
) {
  const normalize = (value: string) =>
    value.normalize('NFKC').toUpperCase().replace(/\s+/g, '');
  if (
    candidate.verificationStatus !== 'LINKED' ||
    candidate.linkedProductId !== product.id ||
    !product.isActive ||
    !product.isPublished ||
    !product.slug ||
    !product.manufacturer ||
    !product.mpn ||
    normalize(product.manufacturer) !== normalize(candidate.manufacturer) ||
    normalize(product.mpn) !== normalize(candidate.mpn)
  ) {
    throw new Error(
      'A linked, active, published BEOS product with matching identity is required',
    );
  }
  const libraryFields = new Set([
    'family',
    'footprint',
    'digikey_part_number',
    'source_part_status',
    'source_snapshot',
  ]);
  if (
    !candidate.sourceUrl ||
    !candidate.sourceProvider ||
    !candidate.specifications ||
    typeof candidate.specifications !== 'object' ||
    Array.isArray(candidate.specifications) ||
    !Object.keys(candidate.specifications).some(
      (key) => !libraryFields.has(key),
    )
  ) {
    throw new Error(
      'Reviewed source information and technical specifications are required',
    );
  }
  const imageApproved = Boolean(
    product.imageUrl &&
    product.imageUrl === candidate.imageUrl &&
    candidate.licenceStatus === 'APPROVED' &&
    product.imageSourceName === candidate.imageSourceName &&
    product.imageSourceUrl === candidate.imageSourceUrl &&
    product.imageSourceVerifiedAt,
  );
  return {
    beos_product_id: product.id,
    slug: product.slug,
    manufacturer: candidate.manufacturer,
    mpn: candidate.mpn,
    brand: candidate.brand,
    model: candidate.model,
    name: candidate.name,
    description: candidate.description,
    category: candidate.category,
    product_type: candidate.productType,
    specifications: candidate.specifications,
    datasheet_url: candidate.datasheetUrl,
    image_url: imageApproved ? product.imageUrl : null,
    image_source_name: imageApproved ? product.imageSourceName : null,
    image_source_url: imageApproved ? product.imageSourceUrl : null,
    image_licence_status: imageApproved ? 'APPROVED' : null,
    source_provider: candidate.sourceProvider,
    source_url: candidate.sourceUrl,
    verified_at: now.toISOString(),
    is_published: true,
    unit_price: null,
    stock_status: 'available_on_request',
  };
}

export async function sendCatalogueChange(
  action: string,
  productId: string,
  payload: unknown,
  env: NodeJS.ProcessEnv = process.env,
  request: typeof fetch = fetch,
) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Catalogue synchronization is not configured');
  }
  const base = env.SUPABASE_URL.replace(/\/$/, '');
  const params = new URLSearchParams(
    action === 'PUBLISH'
      ? { on_conflict: 'beos_product_id' }
      : { beos_product_id: `eq.${productId}` },
  );
  if (action !== 'PUBLISH' && action !== 'UNPUBLISH')
    throw new Error('Unknown catalogue action');
  const response = await request(
    `${base}/rest/v1/mitra_catalogue_products?${params}`,
    {
      method: action === 'PUBLISH' ? 'POST' : 'PATCH',
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
        'content-type': 'application/json',
        prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(
        action === 'PUBLISH' ? payload : { is_published: false },
      ),
      signal: AbortSignal.timeout(15_000),
    },
  );
  if (!response.ok)
    throw new Error(
      `Catalogue synchronization returned HTTP ${response.status}`,
    );
}
