'use client';

import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Package, Plus, Search, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useQuoteCart, StoreCheckoutCartLink } from './store-cart';
import { apiFetch } from '@/lib/api';

interface StoreProduct {
  id: string;
  sku: string;
  name: string;
  slug: string;
  description: string | null;
  category: string;
  productType: string;
  brand: string | null;
  manufacturer: string | null;
  model: string | null;
  imageUrl: string | null;
  unitPrice: string | number | null;
  currency: string;
  verificationStatus?: 'verified' | 'unverified';
  warrantyMonths: number | null;
  stockStatus: 'in_stock' | 'out_of_stock' | 'not_stocked';
}
interface StoreProductPage {
  items: StoreProduct[];
  total: number;
  page: number;
  limit: number;
}

function StoreProductImage({ product }: { product: StoreProduct }) {
  const [failed, setFailed] = useState(false);
  if (!product.imageUrl || failed) {
    return (
      <div className="store-image-unavailable">
        <Package size={42} strokeWidth={1.2} />
        <span>Product photo unavailable</span>
      </div>
    );
  }
  return (
    <img
      src={product.imageUrl}
      alt={product.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

export default function Storefront({ lang }: { lang: string }) {
  const ne = lang === 'ne';
  const t = (en: string, np: string) => (ne ? np : en);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState<'recent' | 'name_asc' | 'name_desc'>(
    'recent',
  );
  const [specDraft, setSpecDraft] = useState({ key: '', value: '' });
  const [specFilter, setSpecFilter] = useState({ key: '', value: '' });
  const [page, setPage] = useState(1);
  const { addItem, addCheckoutItem } = useQuoteCart();
  const deferredSearch = useDeferredValue(search);
  const catalogue = useQuery({
    queryKey: [
      'public-catalogue',
      lang,
      deferredSearch,
      category,
      sort,
      specFilter,
      page,
    ],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '48',
        lang: ne ? 'ne' : 'en',
      });
      if (deferredSearch.trim()) params.set('search', deferredSearch.trim());
      if (category) params.set('category', category);
      params.set('sort', sort);
      if (specFilter.key && specFilter.value) {
        params.set('specKey', specFilter.key);
        params.set('specValue', specFilter.value);
      }
      return apiFetch<StoreProductPage>(
        `/catalogue/products?${params.toString()}`,
      );
    },
  });
  const categoryList = useQuery({
    queryKey: ['public-catalogue-categories', lang],
    queryFn: () =>
      apiFetch<string[]>(
        `/catalogue/products/categories?lang=${ne ? 'ne' : 'en'}`,
      ),
    staleTime: 60_000,
  });
  const categories = categoryList.data ?? [];
  const stockLabel = (product: StoreProduct) => {
    if (product.stockStatus === 'not_stocked')
      return t('Available on request', 'उपलब्धताका लागि सम्पर्क गर्नुहोस्');
    if (product.stockStatus === 'out_of_stock')
      return t('Out of stock', 'स्टकमा छैन');
    return t('In stock', 'स्टकमा उपलब्ध');
  };

  return (
    <section className="store-page">
      <div className="store-commerce-links">
        <StoreCheckoutCartLink lang={lang} />
      </div>
      \n{' '}
      <div className="store-hero">
        <div className="store-hero-copy">
          <p className="store-eyebrow">
            {t(
              'MITRA ELECTRONICS · OFFICIAL STORE',
              'मित्रा इलेक्ट्रोनिक्स · आधिकारिक स्टोर',
            )}
          </p>
          <h1>
            {ne ? (
              <>
                इन्जिनियरिङ कम्पोनेन्टहरू।
                <br />
                <span>वास्तविक प्रयोगका लागि तयार।</span>
              </>
            ) : (
              <>
                Engineering components.
                <br />
                <span>Built for real-world work.</span>
              </>
            )}
          </h1>
          <p>
            {t(
              'Explore electronic components, devices and engineering equipment from MITRA Electronics.',
              'मित्रा इलेक्ट्रोनिक्सका कम्पोनेन्ट, उपकरण तथा इन्जिनियरिङ सामग्रीहरू हेर्नुहोस्।',
            )}
          </p>
          <a className="store-hero-link" href="#store-catalogue">
            {t('Explore products', 'उत्पादनहरू हेर्नुहोस्')} <ArrowRight size={17} />
          </a>
        </div>
        <div className="store-hero-art" aria-hidden="true">
          <div className="store-orbit store-orbit-one" />
          <div className="store-orbit store-orbit-two" />
          <div className="store-chip">
            <Package size={74} strokeWidth={1.1} />
          </div>
          <span className="store-art-tag">
            {t('ENGINEERED IN NEPAL', 'नेपालमा इन्जिनियर गरिएको')}
          </span>
        </div>
      </div>
      <div className="store-trust-row">
        <span>
          <ShieldCheck size={17} />{' '}
          {t('Genuine sourcing & quality checks', 'विश्वसनीय स्रोत र गुणस्तर जाँच')}
        </span>
        <span>{t('Technical product support', 'प्राविधिक उत्पादन सहयोग')}</span>
        <span>
          {t(
            'Bulk & project enquiries welcome',
            'थोक तथा परियोजना सोधपुछ स्वागत छ',
          )}
        </span>
      </div>
      <section className="store-catalogue" id="store-catalogue">
        <header className="store-catalogue-heading">
          <div>
            <p className="store-eyebrow">
              {t('OUR CATALOGUE', 'हाम्रो क्याटलग')}
            </p>
            <h2>{t('Find the right component', 'आवश्यक कम्पोनेन्ट खोज्नुहोस्')}</h2>
            <p>
              {t(
                'Browse products available from MITRA Electronics.',
                'मित्रा इलेक्ट्रोनिक्समा उपलब्ध उत्पादनहरू खोज्नुहोस्।',
              )}
            </p>
          </div>
          <div className="store-filters">
            <label className="store-search">
              <Search size={18} />
              <span className="sr-only">
                {t('Search products', 'उत्पादन खोज्नुहोस्')}
              </span>
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder={t(
                  'Search products, brands or models',
                  'उत्पादन, ब्रान्ड वा मोडेल खोज्नुहोस्',
                )}
              />
            </label>
            <label className="sr-only" htmlFor="store-category">
              {t('Filter category', 'वर्ग छान्नुहोस्')}
            </label>
            <select
              id="store-category"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
            >
              <option value="">{t('All categories', 'सबै वर्ग')}</option>
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="store-sort">
              {t('Sort products', 'उत्पादन क्रम मिलाउनुहोस्')}
            </label>
            <select
              id="store-sort"
              value={sort}
              onChange={(event) => {
                setSort(event.target.value as typeof sort);
                setPage(1);
              }}
            >
              <option value="recent">
                {t('Recently updated', 'भर्खर अद्यावधिक')}
              </option>
              <option value="name_asc">{t('Name A–Z', 'नाम आरोही')}</option>
              <option value="name_desc">{t('Name Z–A', 'नाम अवरोही')}</option>
            </select>
          </div>
        </header>
        <details className="store-spec-filter">
          <summary>
            {t(
              'Filter by technical specification',
              'प्राविधिक विवरणअनुसार छान्नुहोस्',
            )}
          </summary>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSpecFilter({
                key: specDraft.key.trim(),
                value: specDraft.value.trim(),
              });
              setPage(1);
            }}
          >
            <label>
              {t('Specification name', 'विशिष्टताको नाम')}
              <input
                required
                maxLength={100}
                value={specDraft.key}
                onChange={(event) =>
                  setSpecDraft({ ...specDraft, key: event.target.value })
                }
              />
            </label>
            <label>
              {t('Value', 'मान')}
              <input
                required
                maxLength={200}
                value={specDraft.value}
                onChange={(event) =>
                  setSpecDraft({ ...specDraft, value: event.target.value })
                }
              />
            </label>
            <button type="submit">
              {t('Apply filter', 'फिल्टर लागू गर्नुहोस्')}
            </button>
            <button
              type="button"
              onClick={() => {
                setSpecDraft({ key: '', value: '' });
                setSpecFilter({ key: '', value: '' });
                setPage(1);
              }}
            >
              {t('Clear', 'हटाउनुहोस्')}
            </button>
          </form>
        </details>

        {catalogue.isPending ? (
          <div className="store-state">
            {t('Loading product catalogue…', 'उत्पादन सूची लोड हुँदैछ…')}
          </div>
        ) : catalogue.isError ? (
          <div className="store-state store-state-error">
            <p>
              {t(
                'We could not load the catalogue right now.',
                'अहिले उत्पादन सूची लोड गर्न सकिएन।',
              )}
            </p>
            <button type="button" onClick={() => void catalogue.refetch()}>
              {t('Try again', 'पुनः प्रयास गर्नुहोस्')}
            </button>
          </div>
        ) : catalogue.data?.items.length ? (
          <>
            <div className="store-product-grid">
              {catalogue.data.items.map((product) => (
                <article className="store-product-card" key={product.id}>
                  <Link
                    className="store-product-card-link"
                    href={`/${lang}/store/product?slug=${encodeURIComponent(product.slug)}`}
                  >
                    <div className="store-product-image">
                      <StoreProductImage product={product} />
                      <span>{product.category}</span>
                    </div>
                    <div className="store-product-body">
                      <p className="store-product-brand">
                        {product.brand ||
                          product.manufacturer ||
                          product.productType}
                      </p>
                      {product.verificationStatus === 'unverified' && (
                        <p className="store-product-stock" data-stock="out_of_stock">
                          {t('Unverified catalogue entry', 'अप्रमाणित क्याटलग प्रविष्टि')}
                        </p>
                      )}
                      <h3>{product.name}</h3>
                      <p className="store-product-model">
                        {product.model || product.sku}
                      </p>
                      <p
                        className="store-product-stock"
                        data-stock={product.stockStatus}
                      >
                        {stockLabel(product)}
                      </p>
                      <div className="store-product-footer">
                        <strong>
                          {product.unitPrice == null
                            ? t('Price unavailable', 'मूल्य उपलब्ध छैन')
                            : new Intl.NumberFormat('en-NP', {
                            style: 'currency',
                            currency: product.currency,
                            maximumFractionDigits: 2,
                              }).format(Number(product.unitPrice))}
                        </strong>
                        <span>
                          {t('View details', 'विवरण हेर्नुहोस्')}{' '}
                          <ArrowRight size={15} />
                        </span>
                      </div>
                    </div>
                  </Link>
                  <div className="store-product-actions">
                    <button
                      type="button"
                      className="store-add-to-quote"
                      disabled={
                        product.verificationStatus !== 'verified' ||
                        product.unitPrice == null ||
                        Number(product.unitPrice) <= 0 ||
                        product.stockStatus !== 'in_stock'
                      }
                      title={
                        product.stockStatus === 'out_of_stock'
                          ? t('Out of stock', 'स्टकमा छैन')
                          : product.stockStatus === 'not_stocked'
                            ? t(
                                'Available on request',
                                'उपलब्धताका लागि सम्पर्क गर्नुहोस्',
                              )
                            : undefined
                      }
                      onClick={() => {
                        const accepted = addCheckoutItem({
                          id: product.id,
                          sku: product.sku,
                          name: product.name,
                          slug: product.slug,
                          unitPrice: Number(product.unitPrice),
                          currency: product.currency,
                        });
                        if (accepted)
                          toast.success(
                            `${product.name} ${t('added to cart', 'कार्टमा थपियो')}`,
                          );
                        else
                          toast.error(
                            t(
                              'The cart can contain up to 30 different products',
                              'कार्टमा बढीमा ३० फरक उत्पादन राख्न सकिन्छ',
                            ),
                          );
                      }}
                    >
                      <Plus size={15} />
                      {t('Add to cart', 'कार्टमा थप्नुहोस्')}
                    </button>
                    <button
                      type="button"
                      className="store-add-to-quote"
                      onClick={() => {
                        const accepted = addItem({
                          id: product.id,
                          sku: product.sku,
                          name: product.name,
                          slug: product.slug,
                          unitPrice:
                            product.unitPrice == null
                              ? null
                              : Number(product.unitPrice),
                          currency: product.currency,
                        });
                        if (accepted)
                          toast.success(
                            `${product.name} ${t('added to quote basket', 'कोटेसन सूचीमा थपियो')}`,
                          );
                        else
                          toast.error(
                            t(
                              'The quote basket can contain up to 8 different products',
                              'कोटेसन सूचीमा बढीमा ८ फरक उत्पादन राख्न सकिन्छ',
                            ),
                          );
                      }}
                    >
                      <Plus size={15} />
                      {t('Add to quote', 'कोटेसनमा थप्नुहोस्')}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <p className="store-results-count">
              {t(
                `Showing ${(page - 1) * catalogue.data.limit + 1}–${(page - 1) * catalogue.data.limit + catalogue.data.items.length} of ${catalogue.data.total} published products`,
                `${(page - 1) * catalogue.data.limit + 1}–${(page - 1) * catalogue.data.limit + catalogue.data.items.length} मध्ये ${catalogue.data.total} प्रकाशित उत्पादन देखाइँदैछ`,
              )}
            </p>
            {catalogue.data.total > catalogue.data.limit && (
              <nav
                className="store-pagination"
                aria-label={t('Product pages', 'उत्पादन पृष्ठहरू')}
              >
                <button
                  type="button"
                  disabled={page <= 1 || catalogue.isFetching}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  {t('Previous', 'अघिल्लो')}
                </button>
                <span>
                  {t(
                    `Page ${page} of ${Math.ceil(catalogue.data.total / catalogue.data.limit)}`,
                    `पृष्ठ ${page} / ${Math.ceil(catalogue.data.total / catalogue.data.limit)}`,
                  )}
                </span>
                <button
                  type="button"
                  disabled={
                    page >=
                      Math.ceil(catalogue.data.total / catalogue.data.limit) ||
                    catalogue.isFetching
                  }
                  onClick={() => setPage((value) => value + 1)}
                >
                  {t('Next', 'अर्को')}
                </button>
              </nav>
            )}
          </>
        ) : (
          <div className="store-state">
            <Package size={28} />
            <p>
              {t(
                'No published products match this search yet.',
                'यो खोजसँग मिल्ने प्रकाशित उत्पादन हाल उपलब्ध छैन।',
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('');
                setSpecDraft({ key: '', value: '' });
                setSpecFilter({ key: '', value: '' });
                setPage(1);
              }}
            >
              {t('Clear filters', 'फिल्टर हटाउनुहोस्')}
            </button>
          </div>
        )}
      </section>
      <section className="store-bulk-cta">
        <div>
          <p className="store-eyebrow">
            {t('PROJECTS & BULK ORDERS', 'परियोजना तथा थोक अर्डर')}
          </p>
          <h2>
            {t(
              'Need a custom configuration or a larger quantity?',
              'विशेष कन्फिगरेसन वा धेरै परिमाण चाहिन्छ?',
            )}
          </h2>
          <p>
            {t(
              'Talk to our engineering and sales team about project supply, custom devices and technical requirements.',
              'परियोजना आपूर्ति, कस्टम उपकरण र प्राविधिक आवश्यकताबारे हाम्रो इन्जिनियरिङ तथा बिक्री टोलीसँग कुरा गर्नुहोस्।',
            )}
          </p>
        </div>
        <Link href={`/${lang}/contact`}>
          {t('Send an enquiry', 'सोधपुछ पठाउनुहोस्')} <ArrowRight size={17} />
        </Link>
      </section>
    </section>
  );
}
