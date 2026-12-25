'use client';

import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Package,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch, jsonBody } from '@/lib/api';
import { toast } from 'sonner';
import { useQuoteCart } from './store-cart';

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
  mpn: string | null;
  origin: string | null;
  imageUrl: string | null;
  imageAttribution: string | null;
  datasheetUrl?: string | null;
  documentsSlug?: string | null;
  specifications: Record<string, unknown> | null;
  unitPrice: string | number | null;
  currency: string;
  warrantyMonths: number | null;
  stockStatus: 'in_stock' | 'out_of_stock' | 'not_stocked';
  verificationStatus?: 'verified' | 'unverified';
  sourceProvider?: string;
  sourceUrl?: string | null;
}

interface EnquiryForm {
  name: string;
  email: string;
  company: string;
  country: string;
  message: string;
}

const emptyForm: EnquiryForm = {
  name: '',
  email: '',
  company: '',
  country: 'Nepal',
  message: '',
};

export default function StoreProductDetail({
  slug,
  lang,
}: {
  slug: string;
  lang: string;
}) {
  const ne = lang === 'ne';
  const t = (en: string, np: string) => (ne ? np : en);
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState<EnquiryForm>(emptyForm);
  const [imageFailed, setImageFailed] = useState(false);
  const { addItem, addCheckoutItem } = useQuoteCart();
  const product = useQuery({
    queryKey: ['public-catalogue-product', slug, lang],
    queryFn: () =>
      apiFetch<StoreProduct>(
        `/catalogue/products/${encodeURIComponent(slug)}?lang=${lang === 'ne' ? 'ne' : 'en'}`,
      ),
  });
  const productDocuments = useQuery<
    Array<{
      id: string;
      documentType: string;
      title: string;
      locale: string;
      mimeType: string;
      sizeBytes: number;
      downloadUrl: string;
    }>
  >({
    queryKey: ['public-product-documents', slug, lang],
    enabled: Boolean(
      product.data &&
      (product.data.documentsSlug === undefined
        ? product.data.slug
        : product.data.documentsSlug),
    ),
    queryFn: () =>
      apiFetch<
        Array<{
          id: string;
          documentType: string;
          title: string;
          locale: string;
          mimeType: string;
          sizeBytes: number;
          downloadUrl: string;
        }>
      >(
        `/catalogue/products/${encodeURIComponent(product.data?.documentsSlug ?? product.data?.slug ?? slug)}/documents?lang=${lang === 'ne' ? 'ne' : 'en'}`,
      ),
  });
  const related = useQuery({
    queryKey: ['public-related-products', product.data?.category, lang],
    enabled: Boolean(product.data?.category),
    queryFn: () =>
      apiFetch<{ items: StoreProduct[] }>(
        `/catalogue/products?category=${encodeURIComponent(product.data?.category ?? '')}&limit=5&lang=${lang === 'ne' ? 'ne' : 'en'}`,
      ),
  });
  useEffect(() => {
    const item = product.data;
    if (!item) return;

    const titleParts = [
      item.name,
      item.model,
      item.brand || item.manufacturer,
    ].filter(Boolean);
    const title = `${titleParts.join(' | ')} | MITRA Electronics`;
    const description = (
      item.description ||
      `View ${item.name} technical specifications, pricing and stock availability from MITRA Electronics.`
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300);
    const canonical = new URL(window.location.pathname, window.location.origin);
    canonical.searchParams.set('slug', item.slug);

    document.title = title;
    document.documentElement.lang = lang === 'ne' ? 'ne' : 'en';

    const setMeta = (
      attribute: 'name' | 'property',
      key: string,
      content: string,
    ) => {
      let element = document.head.querySelector<HTMLMetaElement>(
        `meta[${attribute}="${key}"]`,
      );
      if (!element) {
        element = document.createElement('meta');
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.content = content;
    };

    setMeta('name', 'description', description);
    setMeta('property', 'og:type', 'product');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonical.toString());
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    let canonicalLink = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonical.toString();
  }, [lang, product.data]);

  const stockLabel =
    product.data?.stockStatus === 'not_stocked'
      ? t('Availability on request', 'उपलब्धताका लागि सम्पर्क गर्नुहोस्')
      : product.data?.stockStatus === 'out_of_stock'
        ? t('Out of stock', 'स्टकमा छैन')
        : t('In stock', 'स्टकमा उपलब्ध');

  const enquiry = useMutation({
    mutationFn: (value: EnquiryForm) => {
      const item = product.data;
      if (!item) throw new Error('Product details are not available');
      const message = [
        `Product: ${item.name}`,
        `SKU: ${item.sku}`,
        `Model: ${item.model || 'Not specified'}`,
        '',
        value.message.trim(),
      ].join('\n');
      return apiFetch<{ received: boolean }>('/public/enquiries', {
        method: 'POST',
        ...jsonBody({
          name: value.name.trim(),
          email: value.email.trim(),
          company: value.company.trim() || undefined,
          country: value.country.trim(),
          need: `Product quotation: ${item.name}`.slice(0, 80),
          message,
          lang,
        }),
      });
    },
    onSuccess: () => {
      setSubmitted(true);
      setForm(emptyForm);
    },
  });

  function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    enquiry.mutate(form);
  }

  if (product.isPending) {
    return (
      <main className="store-page">
        <div className="store-state">
          {t('Loading product details…', 'उत्पादन विवरण लोड हुँदैछ…')}
        </div>
      </main>
    );
  }
  if (product.isError) {
    return (
      <main className="store-page">
        <div className="store-state store-state-error">
          <p>
            {t('This product is not available.', 'यो उत्पादन हाल उपलब्ध छैन।')}
          </p>
          <Link href={`/${lang}/store`}>
            {t('Back to products', 'उत्पादन सूचीमा फर्कनुहोस्')}
          </Link>
        </div>
      </main>
    );
  }
  const item = product.data;
  const specs = Object.entries(item.specifications ?? {});
  const numericPrice = item.unitPrice == null ? Number.NaN : Number(item.unitPrice);
  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.name,
    sku: item.sku,
    ...(item.mpn ? { mpn: item.mpn } : {}),
    ...(item.model ? { model: item.model } : {}),
    ...(item.description ? { description: item.description } : {}),
    ...(item.category ? { category: item.category } : {}),
    ...(item.imageUrl ? { image: item.imageUrl } : {}),
    ...(item.manufacturer
      ? { manufacturer: { '@type': 'Organization', name: item.manufacturer } }
      : {}),
    ...(item.brand ? { brand: { '@type': 'Brand', name: item.brand } } : {}),
    ...(specs.length
      ? {
          additionalProperty: specs
            .filter(([, value]) =>
              ['string', 'number', 'boolean'].includes(typeof value),
            )
            .map(([name, value]) => ({
              '@type': 'PropertyValue',
              name,
              value: String(value),
            })),
        }
      : {}),
    ...(Number.isFinite(numericPrice) &&
    numericPrice > 0 &&
    item.verificationStatus === 'verified' &&
    item.stockStatus === 'in_stock'
      ? {
          offers: {
            '@type': 'Offer',
            price: numericPrice,
            priceCurrency: item.currency,
            ...(item.stockStatus === 'in_stock'
              ? { availability: 'https://schema.org/InStock' }
              : item.stockStatus === 'out_of_stock'
                ? { availability: 'https://schema.org/OutOfStock' }
                : {}),
            url:
              typeof window === 'undefined' ? undefined : window.location.href,
          },
        }
      : {}),
  };

  return (
    <main className="store-page store-detail-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productSchema).replace(/</g, '\\u003c'),
        }}
      />
      <Link className="store-back-link" href={`/${lang}/store`}>
        <ArrowLeft size={16} /> {t('Back to products', 'उत्पादन सूचीमा फर्कनुहोस्')}
      </Link>
      <div className="store-detail-grid">
        <div className="store-detail-image">
          {item.imageUrl && !imageFailed ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              loading="eager"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="store-image-unavailable store-image-unavailable-detail">
              <Package size={88} strokeWidth={1} />
              <span>{t('Product photo unavailable', 'उत्पादनको तस्बिर उपलब्ध छैन')}</span>
            </div>
          )}
          <span>{item.category}</span>
        </div>
        <div className="store-detail-copy">
          <p className="store-eyebrow">
            {item.brand || item.manufacturer || item.productType}
          </p>
          <h1>{item.name}</h1>
          <p className="store-detail-model">
            {item.model
              ? t(`Model: ${item.model}`, `मोडेल: ${item.model}`)
              : `SKU: ${item.sku}`}
            {item.mpn ? ` · MPN: ${item.mpn}` : ''}
          </p>
          <strong className="store-detail-price">
            {item.unitPrice == null
              ? t('Price unavailable', 'मूल्य उपलब्ध छैन')
              : new Intl.NumberFormat('en-NP', {
              style: 'currency',
              currency: item.currency,
              maximumFractionDigits: 2,
                }).format(Number(item.unitPrice))}
          </strong>
          {item.verificationStatus === 'unverified' && (
            <p className="store-detail-note">
              {t(
                `Unverified catalogue information from ${item.sourceProvider ?? 'the source library'}. Confirm specifications before relying on them.`,
                `${item.sourceProvider ?? 'स्रोत पुस्तकालय'} बाट आएको अप्रमाणित क्याटलग जानकारी। प्रयोग गर्नुअघि स्पेसिफिकेसन पुष्टि गर्नुहोस्।`,
              )}
            </p>
          )}
          {item.sourceUrl && (
            <a href={item.sourceUrl} target="_blank" rel="noreferrer">
              {t('View source record', 'स्रोत रेकर्ड हेर्नुहोस्')}
            </a>
          )}
          <p className="store-detail-stock" data-stock={item.stockStatus}>
            {stockLabel}
          </p>
          {item.imageAttribution && (
            <p className="store-detail-attribution">{item.imageAttribution}</p>
          )}
          {item.description && (
            <p className="store-detail-description">{item.description}</p>
          )}
          {item.datasheetUrl && (
            <a href={item.datasheetUrl} target="_blank" rel="noreferrer">
              <FileText size={17} /> {t('View datasheet', 'डाटासिट हेर्नुहोस्')}
            </a>
          )}
          <div className="store-detail-meta">
            {item.warrantyMonths != null && (
              <span>
                <ShieldCheck size={17} />{' '}
                {t(
                  `${item.warrantyMonths} month warranty`,
                  `${item.warrantyMonths} महिनाको वारेन्टी`,
                )}
              </span>
            )}
            {item.origin && (
              <span>
                {t('Country of origin', 'उत्पत्तिको देश')}: {item.origin}
              </span>
            )}
          </div>
          <div className="store-detail-actions">
            <button
              className="store-enquiry-button"
              type="button"
              disabled={
                item.verificationStatus !== 'verified' ||
                item.unitPrice == null ||
                Number(item.unitPrice) <= 0 ||
                item.stockStatus !== 'in_stock'
              }
              title={
                item.stockStatus === 'out_of_stock'
                  ? t('Out of stock', 'स्टकमा छैन')
                  : item.stockStatus === 'not_stocked'
                    ? t('Available on request', 'उपलब्धताका लागि सम्पर्क गर्नुहोस्')
                    : undefined
              }
              onClick={() => {
                const accepted = addCheckoutItem({
                  id: item.id,
                  sku: item.sku,
                  name: item.name,
                  slug: item.slug,
                  unitPrice: Number(item.unitPrice),
                  currency: item.currency,
                });
                if (accepted)
                  toast.success(
                    t('Product added to cart', 'उत्पादन कार्टमा थपियो'),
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
              <Plus size={17} /> {t('Add to cart', 'कार्टमा थप्नुहोस्')}
            </button>
            <button
              className="store-secondary-enquiry-button"
              type="button"
              onClick={() => {
                const accepted = addItem({
                  id: item.id,
                  sku: item.sku,
                  name: item.name,
                  slug: item.slug,
                  unitPrice:
                    item.unitPrice == null ? null : Number(item.unitPrice),
                  currency: item.currency,
                });
                if (accepted)
                  toast.success(
                    t(
                      'Product added to quote basket',
                      'उत्पादन कोटेसन सूचीमा थपियो',
                    ),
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
              <Plus size={17} />{' '}
              {t('Add to quote basket', 'कोटेसन सूचीमा थप्नुहोस्')}
            </button>
            <button
              className="store-secondary-enquiry-button"
              type="button"
              onClick={() => {
                setEnquiryOpen((value) => !value);
                setSubmitted(false);
                enquiry.reset();
              }}
            >
              {t('Request product details', 'उत्पादन विवरण माग्नुहोस्')}{' '}
              <ArrowRight size={17} />
            </button>
          </div>
          <p className="store-detail-note">
            {t(
              'Ask about availability, bulk pricing and delivery details.',
              'उपलब्धता, थोक मूल्य र डेलिभरीबारे सोध्नुहोस्।',
            )}
          </p>
        </div>
      </div>

      {enquiryOpen && (
        <section
          className="store-enquiry-panel"
          aria-labelledby="store-enquiry-title"
        >
          {submitted ? (
            <div className="store-enquiry-success" role="status">
              <ShieldCheck size={30} />
              <h2 id="store-enquiry-title">
                {t('Your enquiry has been received', 'तपाईंको सोधपुछ प्राप्त भयो')}
              </h2>
              <p>
                {t(
                  'Our team will review your product request and contact you.',
                  'हाम्रो टोलीले तपाईंको अनुरोध समीक्षा गरी सम्पर्क गर्नेछ।',
                )}
              </p>
              <button type="button" onClick={() => setEnquiryOpen(false)}>
                {t('Close', 'बन्द गर्नुहोस्')}
              </button>
            </div>
          ) : (
            <>
              <p className="store-eyebrow">
                {t('PRODUCT ENQUIRY', 'उत्पादन सोधपुछ')}
              </p>
              <h2 id="store-enquiry-title">
                {t('Request pricing and availability', 'मूल्य र उपलब्धता माग्नुहोस्')}
              </h2>
              <p>
                {t(
                  'Tell us how to reach you and what you need for this product.',
                  'तपाईंलाई कसरी सम्पर्क गर्ने र यो उत्पादनका लागि के चाहिन्छ बताउनुहोस्।',
                )}
              </p>
              <form onSubmit={submitEnquiry}>
                <div className="store-enquiry-grid">
                  <label>
                    {t('Full name *', 'पूरा नाम *')}
                    <input
                      required
                      minLength={2}
                      maxLength={120}
                      value={form.name}
                      onChange={(event) =>
                        setForm({ ...form, name: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    {t('Email *', 'इमेल *')}
                    <input
                      required
                      type="email"
                      maxLength={254}
                      value={form.email}
                      onChange={(event) =>
                        setForm({ ...form, email: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    {t('Company', 'कम्पनी')}
                    <input
                      maxLength={160}
                      value={form.company}
                      onChange={(event) =>
                        setForm({ ...form, company: event.target.value })
                      }
                    />
                  </label>
                  <label>
                    {t('Country *', 'देश *')}
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={form.country}
                      onChange={(event) =>
                        setForm({ ...form, country: event.target.value })
                      }
                    />
                  </label>
                  <label className="store-enquiry-message">
                    {t('Requirements / quantity *', 'आवश्यकता / परिमाण *')}
                    <textarea
                      required
                      minLength={20}
                      maxLength={3500}
                      rows={4}
                      placeholder={t(
                        'Tell us the quantity, intended use or technical requirements.',
                        'परिमाण, प्रयोगको उद्देश्य वा प्राविधिक आवश्यकता लेख्नुहोस्।',
                      )}
                      value={form.message}
                      onChange={(event) =>
                        setForm({ ...form, message: event.target.value })
                      }
                    />
                  </label>
                </div>
                {enquiry.isError && (
                  <p className="store-enquiry-error" role="alert">
                    {enquiry.error.message ||
                      t(
                        'Could not submit your enquiry. Please try again.',
                        'सोधपुछ पठाउन सकिएन। पुनः प्रयास गर्नुहोस्।',
                      )}
                  </p>
                )}
                <div className="store-enquiry-actions">
                  <button
                    type="button"
                    className="store-enquiry-cancel"
                    onClick={() => setEnquiryOpen(false)}
                  >
                    {t('Cancel', 'रद्द गर्नुहोस्')}
                  </button>
                  <button
                    type="submit"
                    className="store-enquiry-button"
                    disabled={enquiry.isPending}
                  >
                    {enquiry.isPending
                      ? t('Sending…', 'पठाउँदै…')
                      : t('Send product enquiry', 'उत्पादन सोधपुछ पठाउनुहोस्')}{' '}
                    <ArrowRight size={17} />
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      )}

      {(productDocuments.isError ||
        (productDocuments.data?.length ?? 0) > 0) && (
        <section
          className="store-specifications"
          aria-labelledby="store-documents-title"
        >
          <p className="store-eyebrow">
            {t('PRODUCT RESOURCES', 'उत्पादनसम्बन्धी स्रोत सामग्री')}
          </p>
          <h2 id="store-documents-title">
            {t('Datasheets and documents', 'डेटासिट तथा कागजातहरू')}
          </h2>
          {productDocuments.isError ? (
            <p role="status">
              {t(
                'Product documents are temporarily unavailable.',
                'उत्पादनका कागजातहरू अहिले उपलब्ध छैनन्।',
              )}
            </p>
          ) : (
            <ul className="store-product-documents">
              {(productDocuments.data ?? []).map((document) => (
                <li key={document.id}>
                  <FileText size={18} aria-hidden="true" />
                  <a href={document.downloadUrl}>{document.title}</a>
                  <span>
                    {document.documentType.replace(/_/g, ' ').toLowerCase()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {specs.length > 0 && (
        <section className="store-specifications">
          <p className="store-eyebrow">
            {t('TECHNICAL DATA', 'प्राविधिक विवरण')}
          </p>
          <h2>{t('Specifications', 'विशिष्टताहरू')}</h2>
          <dl>
            {specs.map(([key, value]) => (
              <div key={key}>
                <dt>{key.replace(/([A-Z])/g, ' $1')}</dt>
                <dd>
                  {typeof value === 'string' ||
                  typeof value === 'number' ||
                  typeof value === 'boolean'
                    ? String(value)
                    : JSON.stringify(value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {(related.data?.items.filter((entry) => entry.id !== item.id).length ??
        0) > 0 && (
        <section className="store-specifications">
          <h2>{t('Related products', 'सम्बन्धित उत्पादनहरू')}</h2>
          <ul className="store-product-documents">
            {related.data?.items
              .filter((entry) => entry.id !== item.id)
              .slice(0, 4)
              .map((entry) => (
                <li key={entry.id}>
                  <Link
                    href={`/${lang}/store/product?slug=${encodeURIComponent(entry.slug)}`}
                  >
                    {entry.name}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </main>
  );
}
