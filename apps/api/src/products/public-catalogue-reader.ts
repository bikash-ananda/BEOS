export interface CatalogueMetadata {
  beos_product_id: string | null;
  slug: string;
  manufacturer: string;
  brand: string | null;
  mpn: string;
  model: string | null;
  name: string;
  description: string | null;
  category: string;
  product_type: string;
  image_url: string | null;
  image_source_name: string | null;
  image_licence_status: string | null;
  datasheet_url: string | null;
  specifications: Record<string, unknown>;
  updated_at: string;
  verified_at: string;
}

type Fetcher = typeof fetch;
type ReaderConfig = { url: string; key: string };

const fields = [
  'beos_product_id',
  'slug',
  'manufacturer',
  'brand',
  'mpn',
  'model',
  'name',
  'description',
  'category',
  'product_type',
  'image_url',
  'image_source_name',
  'image_licence_status',
  'datasheet_url',
  'specifications',
  'updated_at',
  'verified_at',
].join(',');

export class PublicCatalogueReader {
  private cached?: { expiresAt: number; rows: CatalogueMetadata[] };
  private pending?: Promise<CatalogueMetadata[]>;

  constructor(
    private readonly config: ReaderConfig,
    private readonly request: Fetcher = fetch,
  ) {}

  async published(): Promise<CatalogueMetadata[]> {
    if (this.cached && this.cached.expiresAt > Date.now())
      return this.cached.rows;
    if (!this.pending) {
      this.pending = this.load()
        .then((rows) => {
          this.cached = { rows, expiresAt: Date.now() + 15_000 };
          return rows;
        })
        .finally(() => {
          this.pending = undefined;
        });
    }
    return this.pending;
  }

  private async load(): Promise<CatalogueMetadata[]> {
    const rows: CatalogueMetadata[] = [];
    const base = this.config.url.replace(/\/$/, '');
    while (true) {
      const params = new URLSearchParams({
        select: fields,
        is_published: 'eq.true',
        verified_at: 'not.is.null',
        order: 'id.asc',
        limit: '250',
        offset: String(rows.length),
      });
      const response = await this.request(
        `${base}/rest/v1/mitra_catalogue_products?${params}`,
        {
          headers: { apikey: this.config.key },
          signal: AbortSignal.timeout(15_000),
        },
      );
      if (!response.ok)
        throw new Error('Published catalogue could not be loaded');
      const page: unknown = await response.json();
      if (!Array.isArray(page))
        throw new Error('Published catalogue returned an invalid page');
      if (!page.length) break;
      for (const item of page as unknown[]) {
        if (typeof item !== 'object' || item === null || Array.isArray(item)) {
          throw new Error('Published catalogue returned an invalid record');
        }
        const row = item as Record<string, unknown>;
        if (
          typeof row.slug !== 'string' ||
          typeof row.name !== 'string' ||
          typeof row.manufacturer !== 'string' ||
          typeof row.mpn !== 'string' ||
          typeof row.category !== 'string' ||
          typeof row.updated_at !== 'string' ||
          !Number.isFinite(Date.parse(row.updated_at)) ||
          typeof row.verified_at !== 'string' ||
          !Number.isFinite(Date.parse(row.verified_at))
        ) {
          throw new Error('Published catalogue returned an incomplete record');
        }
        rows.push(row as unknown as CatalogueMetadata);
      }
      if (rows.length > 100_000)
        throw new Error('Published catalogue exceeds the supported size');
    }
    return rows;
  }
}

export function catalogueIdentityMatches(
  product: { manufacturer: string | null; mpn: string | null },
  metadata: CatalogueMetadata,
) {
  const normalize = (value: string) =>
    value.normalize('NFKC').toUpperCase().replace(/\s+/g, '');
  return Boolean(
    product.manufacturer &&
    product.mpn &&
    normalize(product.manufacturer) === normalize(metadata.manufacturer) &&
    normalize(product.mpn) === normalize(metadata.mpn),
  );
}

export function mergeCatalogueMetadata<
  T extends { slug: string | null; updatedAt: Date },
>(product: T, metadata: CatalogueMetadata) {
  return {
    ...product,
    documentsSlug: product.slug,
    slug: metadata.slug,
    name: metadata.name,
    description: metadata.description,
    category: metadata.category,
    productType: metadata.product_type,
    manufacturer: metadata.manufacturer,
    brand: metadata.brand,
    mpn: metadata.mpn,
    model: metadata.model,
    imageUrl:
      metadata.image_licence_status === 'APPROVED' ? metadata.image_url : null,
    imageAttribution:
      metadata.image_licence_status === 'APPROVED'
        ? metadata.image_source_name
        : null,
    datasheetUrl: metadata.datasheet_url,
    specifications: metadata.specifications,
    updatedAt: new Date(
      Math.max(product.updatedAt.getTime(), Date.parse(metadata.updated_at)),
    ),
  };
}

export function catalogueReaderFromEnvironment(
  env: NodeJS.ProcessEnv = process.env,
): PublicCatalogueReader | undefined {
  if (env.MITRA_CATALOGUE_READ_ENABLED !== 'true') return undefined;
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error(
      'Enabled catalogue reads require SUPABASE_URL and SUPABASE_ANON_KEY',
    );
  }
  return new PublicCatalogueReader({
    url: env.SUPABASE_URL,
    key: env.SUPABASE_ANON_KEY,
  });
}
