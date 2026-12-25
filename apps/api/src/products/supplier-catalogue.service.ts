import { Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import type { SupplierProvider } from './dto/supplier-catalogue.dto';

type JsonRecord = Record<string, unknown>;
type PriceBreak = { quantity: number; unitPrice: number; currency: string };

export type SupplierOffer = {
  provider: SupplierProvider;
  supplierPartNumber: string;
  manufacturer: string | null;
  mpn: string | null;
  description: string | null;
  productUrl: string | null;
  imageUrl: string | null;
  datasheetUrl: string | null;
  currency: string | null;
  supplierPrice: number | null;
  supplierPriceBreaks: PriceBreak[];
  supplierQuantityAvailable: number | null;
  priceVerifiedAt: string | null;
  availabilityVerifiedAt: string | null;
  sourceRecordId: string | null;
};

export type SupplierLookupResult = {
  provider: SupplierProvider;
  status: 'ok' | 'not_configured' | 'unavailable';
  retrievedAt: string;
  offers: SupplierOffer[];
};

const CACHE_TTL_MS = 60_000;
const MIN_REQUEST_INTERVAL_MS = 2_000;
const REQUEST_TIMEOUT_MS = 12_000;
const MAX_ATTEMPTS = 3;

function record(value: unknown): JsonRecord | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : undefined;
}

function records(value: unknown): JsonRecord[] {
  return Array.isArray(value)
    ? value.map(record).filter((item): item is JsonRecord => item !== undefined)
    : [];
}

function text(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value))
      return String(value);
  }
  return null;
}

function numeric(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0)
    return value;
  if (typeof value === 'string') {
    const match = value.replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    if (match) return Number(match[0]);
  }
  return null;
}

function safeProductUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function firstArray(...values: unknown[]): JsonRecord[] {
  for (const value of values) {
    const result = records(value);
    if (result.length) return result;
  }
  return [];
}

function parsePriceBreaks(value: unknown, fallbackCurrency: string | null) {
  return records(value)
    .map((item) => {
      const quantity = numeric(
        item.Quantity ?? item.quantity ?? item.BreakQuantity,
      );
      const unitPrice = numeric(item.Price ?? item.UnitPrice ?? item.price);
      const currency = text(item.Currency ?? item.currency, fallbackCurrency);
      return quantity !== null && unitPrice !== null && currency
        ? { quantity, unitPrice, currency }
        : null;
    })
    .filter((item): item is PriceBreak => item !== null);
}

function offer(
  provider: SupplierProvider,
  item: JsonRecord,
  retrievedAt: string,
): SupplierOffer | undefined {
  const supplierPartNumber = text(
    item.MouserPartNumber,
    item.DigiKeyPartNumber,
    item.LCSCPartNumber,
    item.lcscPartNumber,
    item.PartNumber,
    item.sku,
    item.productCode,
  );
  if (!supplierPartNumber) return undefined;
  const currency = text(
    item.Currency,
    item.currency,
    item.currencyCode,
    records(item.PriceBreaks ?? item.prices ?? item.priceBreaks)[0]?.Currency,
    records(item.PriceBreaks ?? item.prices ?? item.priceBreaks)[0]?.currency,
  );
  const priceBreaks = parsePriceBreaks(
    item.PriceBreaks ?? item.prices ?? item.priceBreaks,
    currency,
  );
  const directPrice = numeric(item.UnitPrice ?? item.unitPrice ?? item.price);
  const stock = numeric(
    item.AvailabilityInStock ??
      item.QuantityAvailable ??
      item.quantityAvailable ??
      item.stockQuantity ??
      item.stock,
  );
  const manufacturer = text(
    record(item.Manufacturer)?.Name,
    item.Manufacturer,
    item.ManufacturerName,
    item.manufacturer,
  );
  const mpn = text(
    item.ManufacturerPartNumber,
    item.manufacturerPartNumber,
    item.mpn,
  );
  const description = text(
    item.Description,
    item.description,
    item.productDescription,
  );
  const productUrl = safeProductUrl(
    item.ProductDetailUrl ?? item.ProductUrl ?? item.productUrl,
  );
  const imageUrl = safeProductUrl(
    item.PhotoUrl ??
      item.photoUrl ??
      item.ImageUrl ??
      item.imageUrl ??
      item.ImagePath ??
      item.imagePath ??
      item.ProductImageUrl ??
      item.productImageUrl,
  );
  const datasheetUrl = safeProductUrl(
    item.DatasheetUrl ??
      item.DataSheetUrl ??
      item.datasheetUrl ??
      item.DataSheetLink ??
      item.dataSheetLink,
  );
  return {
    provider,
    supplierPartNumber,
    manufacturer,
    mpn,
    description,
    productUrl,
    imageUrl,
    datasheetUrl,
    currency,
    supplierPrice: directPrice ?? priceBreaks[0]?.unitPrice ?? null,
    supplierPriceBreaks: priceBreaks,
    supplierQuantityAvailable: stock,
    priceVerifiedAt:
      directPrice !== null || priceBreaks.length > 0 ? retrievedAt : null,
    availabilityVerifiedAt: stock !== null ? retrievedAt : null,
    sourceRecordId: supplierPartNumber,
  };
}

function nestedRecords(payload: unknown, provider: SupplierProvider) {
  const root = record(payload);
  if (!root) return [];
  if (provider === 'mouser') {
    const result = record(root.SearchResults);
    return firstArray(result?.Parts, root.Parts);
  }
  if (provider === 'digikey') {
    const product = record(root.Product);
    if (product) return [product];
    return firstArray(root.Products, root.products);
  }
  const data = record(root.data) ?? root;
  return firstArray(data.products, data.items, data.list, data.result);
}

function retryDelay(response: Response | undefined, attempt: number) {
  const header = response?.headers.get('retry-after');
  const seconds = header ? Number(header) : Number.NaN;
  const fromHeader = Number.isFinite(seconds) ? seconds * 1000 : 0;
  return Math.min(10_000, Math.max(fromHeader, 250 * 2 ** attempt));
}

@Injectable()
export class SupplierCatalogueService {
  private readonly cache = new Map<
    string,
    { expiresAt: number; result: SupplierLookupResult }
  >();
  private readonly nextRequestAt = new Map<SupplierProvider, number>();
  private digikeyToken?: { value: string; expiresAt: number };

  async lookup(input: {
    mpn: string;
    manufacturer?: string;
    provider?: SupplierProvider;
  }): Promise<SupplierLookupResult[]> {
    const mpn = input.mpn.trim();
    const manufacturer = input.manufacturer?.trim();
    if (!mpn) return [];
    const providers: SupplierProvider[] = input.provider
      ? [input.provider]
      : ['mouser', 'digikey', 'lcsc'];
    return Promise.all(
      providers.map((provider) =>
        this.cachedLookup(provider, mpn, manufacturer),
      ),
    );
  }

  private async cachedLookup(
    provider: SupplierProvider,
    mpn: string,
    manufacturer?: string,
  ): Promise<SupplierLookupResult> {
    const key = `${provider}:${manufacturer?.toUpperCase() ?? ''}:${mpn.toUpperCase()}`;
    const now = Date.now();
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > now) return cached.result;
    const retrievedAt = new Date(now).toISOString();
    if (!this.configured(provider)) {
      return { provider, status: 'not_configured', retrievedAt, offers: [] };
    }
    try {
      const payload =
        provider === 'mouser'
          ? await this.mouser(mpn, manufacturer)
          : provider === 'digikey'
            ? await this.digikey(mpn)
            : await this.lcsc(mpn);
      const result: SupplierLookupResult = {
        provider,
        status: 'ok',
        retrievedAt,
        offers: nestedRecords(payload, provider)
          .map((item) => offer(provider, item, retrievedAt))
          .filter((item): item is SupplierOffer => item !== undefined),
      };
      this.cache.set(key, { result, expiresAt: Date.now() + CACHE_TTL_MS });
      return result;
    } catch {
      return { provider, status: 'unavailable', retrievedAt, offers: [] };
    }
  }

  private configured(provider: SupplierProvider) {
    if (provider === 'mouser')
      return Boolean(process.env.MOUSER_SEARCH_API_KEY);
    if (provider === 'digikey')
      return Boolean(
        process.env.DIGIKEY_CLIENT_ID && process.env.DIGIKEY_CLIENT_SECRET,
      );
    return Boolean(
      process.env.LCSC_API_KEY &&
      process.env.LCSC_API_SECRET &&
      process.env.LCSC_API_BASE_URL,
    );
  }

  private async mouser(mpn: string, manufacturer?: string) {
    const path = manufacturer ? 'keywordandmanufacturer' : 'keyword';
    const url = new URL(`https://api.mouser.com/api/v2/search/${path}`);
    url.searchParams.set('apiKey', process.env.MOUSER_SEARCH_API_KEY!);
    const requestBody = manufacturer
      ? {
          SearchByKeywordMfrNameRequest: {
            keyword: mpn,
            manufacturerName: manufacturer,
          },
        }
      : { SearchByKeywordRequest: { keyword: mpn } };
    return this.request('mouser', url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
  }

  private async digikey(mpn: string) {
    const token = await this.getDigiKeyToken();
    const url = new URL(
      `https://api.digikey.com/products/v4/search/${encodeURIComponent(mpn)}/productdetails`,
    );
    return this.request('digikey', url, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-DIGIKEY-Client-Id': process.env.DIGIKEY_CLIENT_ID!,
        'X-DIGIKEY-Locale-Site': process.env.DIGIKEY_SITE ?? 'US',
        'X-DIGIKEY-Locale-Language': process.env.DIGIKEY_LANGUAGE ?? 'en',
        'X-DIGIKEY-Locale-Currency': process.env.DIGIKEY_CURRENCY ?? 'USD',
        Accept: 'application/json',
      },
    });
  }

  private async getDigiKeyToken() {
    if (this.digikeyToken && this.digikeyToken.expiresAt > Date.now() + 30_000)
      return this.digikeyToken.value;
    const body = new URLSearchParams({
      client_id: process.env.DIGIKEY_CLIENT_ID!,
      client_secret: process.env.DIGIKEY_CLIENT_SECRET!,
      grant_type: 'client_credentials',
    });
    const response = await this.request(
      'digikey',
      new URL('https://api.digikey.com/v1/oauth2/token'),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      },
    );
    const result = record(response);
    const token = text(result?.access_token);
    const expiresIn = numeric(result?.expires_in) ?? 3600;
    if (!token) throw new Error('DigiKey OAuth returned no access token');
    this.digikeyToken = {
      value: token,
      expiresAt: Date.now() + expiresIn * 1000,
    };
    return token;
  }

  private async lcsc(mpn: string) {
    const baseText = process.env.LCSC_API_BASE_URL!;
    const base = new URL(baseText);
    if (
      base.protocol !== 'https:' ||
      !(base.hostname === 'lcsc.com' || base.hostname.endsWith('.lcsc.com')) ||
      base.username ||
      base.password
    ) {
      throw new Error('LCSC API base URL must be a trusted HTTPS LCSC host');
    }
    const url = new URL('/rest/api/agent/product/v1/keywordsearch', base);
    const key = process.env.LCSC_API_KEY!;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomBytes(8).toString('hex');
    const secret = process.env.LCSC_API_SECRET!;
    const signature = createHash('sha1')
      .update(
        `key=${key}&nonce=${nonce}&secret=${secret}&timestamp=${timestamp}`,
      )
      .digest('hex');
    url.search = new URLSearchParams({
      key,
      nonce,
      timestamp,
      signature,
      keyword: mpn,
    }).toString();
    return this.request('lcsc', url, {
      headers: { Accept: 'application/json' },
    });
  }

  private async request(
    provider: SupplierProvider,
    url: URL,
    init: RequestInit,
  ): Promise<unknown> {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      const now = Date.now();
      const delay = Math.max(
        0,
        (this.nextRequestAt.get(provider) ?? now) - now,
      );
      if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
      this.nextRequestAt.set(provider, Date.now() + MIN_REQUEST_INTERVAL_MS);
      let response: Response;
      try {
        response = await fetch(url, {
          ...init,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
      } catch (error) {
        if (attempt === MAX_ATTEMPTS - 1) throw error;
        await new Promise((resolve) =>
          setTimeout(resolve, retryDelay(undefined, attempt)),
        );
        continue;
      }
      if (response.ok) return response.json();
      if (
        attempt === MAX_ATTEMPTS - 1 ||
        (response.status < 500 && response.status !== 429)
      ) {
        throw new Error(`Supplier API returned ${response.status}`);
      }
      await new Promise((resolve) =>
        setTimeout(resolve, retryDelay(response, attempt)),
      );
    }
    throw new Error('Supplier API request attempts exhausted');
  }
}
