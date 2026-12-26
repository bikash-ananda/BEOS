'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useDeferredValue, useState } from 'react';
import { toast } from 'sonner';
import { useSession } from '@/components/session-boundary';
import { Button, PermissionState, QueryGate } from '@/components/ui';
import { apiFetch, type ApiPath } from '@/lib/api';

type Candidate = {
  id: string;
  manufacturer: string;
  brand: string | null;
  mpn: string;
  model: string | null;
  name: string;
  description: string | null;
  category: string;
  productType: string;
  imageUrl: string | null;
  datasheetUrl: string | null;
  specifications: Record<string, unknown> | null;
  sourceProvider: string;
  sourceRecordId: string | null;
  sourceUrl: string | null;
  imageSourceName: string | null;
  imageSourceUrl: string | null;
  licenceStatus: string;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED' | 'LINKED';
  reviewNotes: string | null;
  linkedProductId: string | null;
};
type CandidatePage = {
  items: Candidate[];
  total: number;
  page: number;
  limit: number;
};
type Product = {
  id: string;
  sku: string;
  name: string;
  manufacturer: string | null;
  mpn: string | null;
};

export default function MasterPartLibraryWorkspace() {
  const session = useSession();
  const client = useQueryClient();
  const canRead = session.permissions.includes('products.read');
  const canWrite = session.permissions.includes('products.write');
  const canManage = session.permissions.includes('products.manage');
  const canPublish = session.permissions.includes('products.catalogue.manage');
  const [search, setSearch] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [specificationText, setSpecificationText] = useState('');
  const [editError, setEditError] = useState('');
  const [approvals, setApprovals] = useState<
    Record<string, { technical: boolean; publication: boolean }>
  >({});
  const [productSearch, setProductSearch] = useState('');
  const [selectedProducts, setSelectedProducts] = useState<
    Record<string, string>
  >({});
  const deferredSearch = useDeferredValue(search);
  const deferredProductSearch = useDeferredValue(productSearch);

  const candidates = useQuery({
    queryKey: [
      'master-part-candidates',
      deferredSearch,
      manufacturer,
      category,
      status,
      page,
    ],
    enabled: canRead,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: '30' });
      if (deferredSearch.trim().length >= 2)
        params.set('search', deferredSearch.trim());
      if (manufacturer.trim()) params.set('manufacturer', manufacturer.trim());
      if (category.trim()) params.set('category', category.trim());
      if (status) params.set('status', status);
      return apiFetch<CandidatePage>(
        `/products/master-library?${params.toString()}`,
      );
    },
  });

  const products = useQuery({
    queryKey: ['master-library-product-targets', deferredProductSearch],
    enabled: canRead && deferredProductSearch.trim().length >= 2,
    queryFn: () => {
      const params = new URLSearchParams({
        page: '1',
        limit: '30',
        search: deferredProductSearch.trim(),
      });
      return apiFetch<{ items: Product[]; total: number }>(
        `/products?${params.toString()}`,
      );
    },
  });
  const syncJobs = useQuery({
    queryKey: ['catalogue-sync-jobs'],
    enabled: canPublish,
    queryFn: () =>
      apiFetch<
        Array<{
          productId: string;
          candidateId: string | null;
          action: string;
          status: string;
          attempts: number;
          lastError: string | null;
        }>
      >('/products/catalogue-sync/jobs'),
  });
  const syncAction = useMutation({
    mutationFn: ({ path, body }: { path: ApiPath; body?: object }) =>
      apiFetch<{ status?: string; lastError?: string }>(path, {
        method: 'POST',
        ...(body
          ? {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(body),
            }
          : {}),
      }),
    onSuccess: async (result) => {
      if (result.status === 'FAILED')
        toast.error(result.lastError || 'Catalogue synchronization failed');
      else toast.success('Catalogue synchronization updated');
      await client.invalidateQueries({ queryKey: ['catalogue-sync-jobs'] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const [catalogueFile, setCatalogueFile] = useState<File | null>(null);
  const [enrichmentOffset, setEnrichmentOffset] = useState(0);
  const uploadCatalogue = useMutation({
    mutationFn: async () => {
      if (!catalogueFile) throw new Error('Choose a CSV or XLSX file first');
      const body = new FormData();
      body.append('file', catalogueFile);
      return apiFetch<{
        rows: number;
        inserted: number;
        enriched: number;
        unchanged: number;
        preserved: number;
        categoryConflicts: number;
        duplicatesSkipped: number;
      }>('/products/master-library/bulk-upload', {
        method: 'POST',
        body,
      });
    },
    onSuccess: async (result) => {
      toast.success(
        result.inserted +
          ' new, ' +
          result.enriched +
          ' enriched, ' +
          result.unchanged +
          ' unchanged; ' +
          result.preserved +
          ' reviewed records preserved; ' +
          result.categoryConflicts +
          ' category conflicts; ' +
          result.duplicatesSkipped +
          ' concurrent duplicates skipped',
      );
      setCatalogueFile(null);
      await client.invalidateQueries({
        queryKey: ['master-part-candidates'],
      });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const enrichDatasheets = useMutation({
    mutationFn: () =>
      apiFetch<{
        processed: number;
        enriched: number;
        skipped: number;
        total: number;
        nextOffset: number;
        remaining: number;
        outcomes: Array<{
          mpn: string;
          status: string;
          fieldsAdded?: string[];
        }>;
      }>(
        `/products/master-library/enrich-datasheets?limit=20&offset=${enrichmentOffset}`,
        { method: 'POST' },
      ),
    onSuccess: async (result) => {
      setEnrichmentOffset(result.remaining > 0 ? result.nextOffset : 0);
      toast.success(
        'Datasheets checked: ' +
          result.processed +
          '/' +
          result.total +
          ', enriched: ' +
          result.enriched +
          ', skipped: ' +
          result.skipped +
          ', remaining: ' +
          result.remaining,
      );
      await client.invalidateQueries({ queryKey: ['master-part-candidates'] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const importSupabaseCandidates = useMutation({
    mutationFn: () =>
      apiFetch<{
        read: number;
        created: number;
        refreshed: number;
        preserved: number;
      }>('/products/master-library/import-supabase', { method: 'POST' }),
    onSuccess: async (result) => {
      toast.success(
        `Queue updated: ${result.created} added, ${result.refreshed} refreshed, ${result.preserved} reviewed records preserved`,
      );
      await client.invalidateQueries({ queryKey: ['master-part-candidates'] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const reviewCandidate = useMutation({
    mutationFn: ({
      candidateId,
      status,
    }: {
      candidateId: string;
      status: 'VERIFIED' | 'REJECTED';
    }) =>
      apiFetch(`/products/master-library/${candidateId}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      }),
    onSuccess: async () => {
      toast.success('Master part review saved');
      await client.invalidateQueries({ queryKey: ['master-part-candidates'] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const linkCandidate = useMutation({
    mutationFn: ({
      candidateId,
      productId,
    }: {
      candidateId: string;
      productId: string;
    }) =>
      apiFetch<{
        candidateId: string;
        productId: string;
        imageApplied: boolean;
      }>(`/products/master-library/${candidateId}/link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      }),
    onSuccess: async (result) => {
      toast.success(
        result.imageApplied
          ? 'Master data linked; licensed manufacturer image added'
          : 'Master data linked to the selected product',
      );
      await Promise.all([
        client.invalidateQueries({ queryKey: ['master-part-candidates'] }),
        client.invalidateQueries({ queryKey: ['products'] }),
      ]);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const uploadCandidateImage = useMutation({
    mutationFn: async () => {
      if (!editing || !imageFile) throw new Error('Choose a product image first');
      if (!editing.imageSourceName?.trim() || !editing.imageSourceUrl?.trim()) {
        throw new Error('Enter the image source name and source page URL first');
      }
      const body = new FormData();
      body.append('file', imageFile);
      body.append('sourceName', editing.imageSourceName);
      body.append('sourceUrl', editing.imageSourceUrl);
      return apiFetch(`/products/master-library/${editing.id}/image`, {
        method: 'POST',
        body,
      });
    },
    onSuccess: async () => {
      setImageFile(null);
      toast.success('Image uploaded; rights status set to review required');
      await client.invalidateQueries({ queryKey: ['master-part-candidates'] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const saveCandidate = useMutation({
    mutationFn: async (candidate: Candidate) => {
      const specifications: unknown = JSON.parse(specificationText);
      if (
        !specifications ||
        typeof specifications !== 'object' ||
        Array.isArray(specifications)
      ) {
        throw new Error('Specifications must be a JSON object');
      }
      return apiFetch('/products/master-library', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          manufacturer: candidate.manufacturer,
          mpn: candidate.mpn,
          name: candidate.name,
          category: candidate.category,
          description: candidate.description ?? undefined,
          brand: candidate.brand ?? undefined,
          model: candidate.model ?? undefined,
          productType: candidate.productType,
          imageUrl: candidate.imageUrl ?? undefined,
          imageSourceName: candidate.imageSourceName ?? undefined,
          imageSourceUrl: candidate.imageSourceUrl ?? undefined,
          datasheetUrl: candidate.datasheetUrl ?? undefined,
          sourceProvider: candidate.sourceProvider,
          sourceRecordId: candidate.sourceRecordId ?? undefined,
          sourceUrl: candidate.sourceUrl ?? undefined,
          licenceStatus: candidate.licenceStatus,
          specifications,
        }),
      });
    },
    onSuccess: async () => {
      setEditing(null);
      setEditError('');
      toast.success('Candidate saved for review');
      await client.invalidateQueries({ queryKey: ['master-part-candidates'] });
    },
    onError: (error: Error) => setEditError(error.message),
  });

  if (!canRead) {
    return (
      <main className="workspace-page">
        <PermissionState>
          Your role does not include access to the product catalogue.
        </PermissionState>
      </main>
    );
  }

  return (
    <main className="workspace-page customers-page products-page">
      <section className="page-heading">
        <div>
          <p className="rail-label">MITRA / Commerce / Product data</p>
          <h1>Manufacturer master library</h1>
          <p>
            Search verified manufacturer part records and link their technical
            data to an existing Mitra product. Stock and prices are never
            changed here.
          </p>
        </div>
        <div className="products-heading-actions">
          {canManage && (
            <Button
              type="button"
              variant="secondary"
              disabled={importSupabaseCandidates.isPending}
              onClick={() => importSupabaseCandidates.mutate()}
            >
              <RefreshCw size={16} />
              {importSupabaseCandidates.isPending
                ? 'Importing pending records…'
                : 'Import pending Supabase records'}
            </Button>
          )}
          <Link href="/products" className="master-library-back">
            <ArrowLeft size={16} /> Product catalogue
          </Link>
        </div>
      </section>
      {canManage && (
        <section className="master-part-card" aria-label="Bulk catalogue upload">
          <div className="master-part-content">
            <h2>Bulk product import</h2>
            <p>
              <a href="/templates/mitra-catalogue-template.csv" download>Download CSV template</a>
              {' · '}
              <a href="https://github.com/bikash-ananda/BEOS/blob/main/docs/MITRA_CATALOGUE_IMPORT_GUIDE.md" target="_blank" rel="noreferrer">Collection guide</a>
            </p>
            <Button
              type="button"
              variant="secondary"
              disabled={enrichDatasheets.isPending}
              onClick={() => enrichDatasheets.mutate()}
            >
              {enrichDatasheets.isPending
                ? 'Reading datasheets…'
                : enrichmentOffset > 0
                  ? 'Continue datasheet enrichment (' + enrichmentOffset + ')'
                  : 'Enrich pending datasheets'}
            </Button>

            <p>Upload CSV or Excel (.xlsx). Required: manufacturer, mpn, name, category, sourceUrl. Optional: brand, model, description, productType, specifications (JSON), imageUrl, imageSourceName, imageSourceUrl, licenceStatus, datasheetUrl, sourceProvider. Every image URL must include its image source name and source page. Unknown rights remain UNKNOWN or REVIEW_REQUIRED.</p>
            <div className="master-part-link-row">
              <label>Product list (CSV / XLSX)<input type="file" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => setCatalogueFile(event.target.files?.[0] ?? null)} /></label>
              <Button type="button" disabled={!catalogueFile || uploadCatalogue.isPending} onClick={() => uploadCatalogue.mutate()}>{uploadCatalogue.isPending ? 'Importing…' : 'Upload and import'}</Button>
            </div>
            <p className="muted-copy">Maximum 10 MB and 5,000 rows. All imported rows enter Pending Review; price, stock and publication are not created.</p>
          </div>
        </section>
      )}
      {canManage && (
        <p className="muted-copy">
          Import adds pending records to this review queue. It does not verify,
          publish, price or stock them.
        </p>
      )}

      <section className="scope-register customer-register">
        {canPublish && (
          <section className="master-part-card">
            <div className="master-part-content">
              <h2>Catalogue synchronization</h2>
              {syncJobs.isError && (
                <p role="alert">Synchronization jobs could not be loaded.</p>
              )}
              {(syncJobs.data ?? []).map((job) => (
                <p key={job.productId}>
                  {job.productId} · {job.action} · {job.status} · {job.attempts}{' '}
                  attempts
                  {job.lastError ? ` · ${job.lastError}` : ''}
                  {job.status === 'FAILED' || job.status === 'PENDING' ? (
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={syncAction.isPending}
                      onClick={() =>
                        syncAction.mutate({
                          path: `/products/catalogue-sync/${job.productId}/retry`,
                        })
                      }
                    >
                      Retry
                    </Button>
                  ) : null}
                </p>
              ))}
            </div>
          </section>
        )}
        <header className="customer-register-header">
          <div>
            <h2>Master part candidates</h2>
            <p>
              {candidates.data?.total ?? 0} matching records · Pending records
              require review before linking.
            </p>
          </div>
          <label className="customer-search">
            <Search aria-hidden="true" />
            <span className="sr-only">
              Search manufacturer, MPN or component
            </span>
            <input
              type="search"
              value={search}
              placeholder="Search manufacturer, MPN, model or component"
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>
        </header>
        <div className="master-part-link-row">
          <label>
            Manufacturer
            <input
              value={manufacturer}
              onChange={(event) => {
                setManufacturer(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            Category
            <input
              value={category}
              onChange={(event) => {
                setCategory(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            Review status
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All active reviews</option>
              {['PENDING', 'VERIFIED', 'REJECTED', 'LINKED'].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
        </div>

        <QueryGate queries={[candidates]} label="Master part library">
          {candidates.data?.items.length ? (
            <div className="master-part-list">
              {candidates.data.items.map((candidate) => (
                <article className="master-part-card" key={candidate.id}>
                  <div className="master-part-visual">
                    {candidate.imageUrl ? (
                      <img
                        src={candidate.imageUrl}
                        alt={candidate.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="master-part-no-image">
                        No verified image
                      </div>
                    )}
                  </div>
                  <div className="master-part-content">
                    <div className="master-part-heading">
                      <div>
                        <h3>{candidate.name}</h3>
                        <p>
                          {candidate.manufacturer}
                          {candidate.brand
                            ? ` · ${candidate.brand}`
                            : ''} · {candidate.category}
                        </p>
                      </div>
                      <span
                        className={`customer-status ${candidate.verificationStatus === 'VERIFIED' ? 'customer-status-active' : 'customer-status-inactive'}`}
                      >
                        {candidate.verificationStatus}
                      </span>
                    </div>
                    <p className="master-part-mpn">
                      MPN: <strong>{candidate.mpn}</strong>
                      {candidate.model ? ` · Model: ${candidate.model}` : ''}
                    </p>
                    {candidate.description && <p>{candidate.description}</p>}
                    {candidate.specifications && (
                      <dl className="master-part-specs">
                        {Object.entries(candidate.specifications).map(
                          ([key, value]) => (
                            <div key={key}>
                              <dt>{key}</dt>
                              <dd>
                                {typeof value === 'string'
                                  ? value
                                  : JSON.stringify(value)}
                              </dd>
                            </div>
                          ),
                        )}
                      </dl>
                    )}
                    <div className="master-part-meta">
                      <span>Provider: {candidate.sourceProvider}</span>
                      <span>Image rights: {candidate.licenceStatus}</span>
                      {candidate.imageSourceName && <span>Image source: {candidate.imageSourceName}</span>}
                      {candidate.imageSourceUrl && (
                        <a href={candidate.imageSourceUrl} target="_blank" rel="noreferrer">
                          Image source page <ExternalLink size={13} />
                        </a>
                      )}
                      {candidate.datasheetUrl && (
                        <a
                          href={candidate.datasheetUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Datasheet <ExternalLink size={13} />
                        </a>
                      )}
                      {candidate.sourceUrl && (
                        <a
                          href={candidate.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Internal source record <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                    {candidate.verificationStatus === 'PENDING' &&
                      candidate.reviewNotes && (
                        <p className="master-part-review-note">
                          {candidate.reviewNotes}
                        </p>
                      )}
                    {canManage &&
                      (candidate.verificationStatus === 'PENDING' ||
                        candidate.verificationStatus === 'VERIFIED') && (
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            setEditing(candidate);
                            setImageFile(null);
                            setSpecificationText(
                              JSON.stringify(
                                candidate.specifications ?? {},
                                null,
                                2,
                              ),
                            );
                            setEditError('');
                          }}
                        >
                          Edit technical data
                        </Button>
                      )}
                    {editing?.id === candidate.id && (
                      <form
                        className="master-part-link-row"
                        onSubmit={(event) => {
                          event.preventDefault();
                          saveCandidate.mutate(editing);
                        }}
                      >
                        <label>
                          Product name
                          <input
                            required
                            value={editing.name}
                            onChange={(event) =>
                              setEditing({
                                ...editing,
                                name: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label>
                          Category
                          <input
                            required
                            value={editing.category}
                            onChange={(event) =>
                              setEditing({
                                ...editing,
                                category: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label>
                          Description
                          <textarea
                            value={editing.description ?? ''}
                            onChange={(event) =>
                              setEditing({
                                ...editing,
                                description: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label>
                          Product image URL
                          <input
                            type="url"
                            value={editing.imageUrl ?? ''}
                            onChange={(event) =>
                              setEditing({ ...editing, imageUrl: event.target.value || null })
                            }
                          />
                        </label>
                        <label>
                          Upload product image (JPEG, PNG or WebP; max 5 MB)
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
                          />
                        </label>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={!imageFile || uploadCandidateImage.isPending || !editing.imageSourceName?.trim() || !editing.imageSourceUrl?.trim()}
                          onClick={() => uploadCandidateImage.mutate()}
                        >
                          {uploadCandidateImage.isPending ? 'Uploading image…' : 'Upload image to Supabase'}
                        </Button>
                        <p className="muted-copy">
                          Uploaded images stay unpublished until image reuse rights are reviewed and approved.
                        </p>
                        <label>
                          Image source name
                          <input
                            value={editing.imageSourceName ?? ''}
                            onChange={(event) => setEditing({ ...editing, imageSourceName: event.target.value || null })}
                          />
                        </label>
                        <label>
                          Image source page URL
                          <input
                            type="url"
                            value={editing.imageSourceUrl ?? ''}
                            onChange={(event) => setEditing({ ...editing, imageSourceUrl: event.target.value || null })}
                          />
                        </label>
                        <label>
                          Datasheet URL
                          <input
                            type="url"
                            value={editing.datasheetUrl ?? ''}
                            onChange={(event) =>
                              setEditing({ ...editing, datasheetUrl: event.target.value || null })
                            }
                          />
                        </label>
                        <label>
                          Source product URL
                          <input
                            type="url"
                            value={editing.sourceUrl ?? ''}
                            onChange={(event) =>
                              setEditing({ ...editing, sourceUrl: event.target.value || null })
                            }
                          />
                        </label>
                        <label>
                          Image licence status
                          <select
                            value={editing.licenceStatus}
                            onChange={(event) =>
                              setEditing({ ...editing, licenceStatus: event.target.value })
                            }
                          >
                            <option value="UNKNOWN">Unknown — do not publish image</option>
                            <option value="REVIEW_REQUIRED">Review required — do not publish image</option>
                            <option value="LINK_ONLY">Link only</option>
                            <option value="APPROVED">Approved for reuse</option>
                            <option value="RESTRICTED">Restricted — do not publish</option>
                          </select>
                        </label>
                        <label>
                          Specifications (JSON)
                          <textarea
                            rows={8}
                            value={specificationText}
                            onChange={(event) =>
                              setSpecificationText(event.target.value)
                            }
                          />
                        </label>
                        {editError && <p role="alert">{editError}</p>}
                        <Button
                          type="submit"
                          disabled={saveCandidate.isPending}
                        >
                          Save for review
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </Button>
                      </form>
                    )}
                    {candidate.verificationStatus === 'PENDING' &&
                      canManage && (
                        <div className="master-part-review-actions">
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={reviewCandidate.isPending}
                            onClick={() =>
                              reviewCandidate.mutate({
                                candidateId: candidate.id,
                                status: 'REJECTED',
                              })
                            }
                          >
                            Reject candidate
                          </Button>
                          <Button
                            type="button"
                            disabled={reviewCandidate.isPending}
                            onClick={() =>
                              reviewCandidate.mutate({
                                candidateId: candidate.id,
                                status: 'VERIFIED',
                              })
                            }
                          >
                            Verify exact part
                          </Button>
                        </div>
                      )}
                    {candidate.verificationStatus === 'LINKED' ? (
                      <>
                        <p className="master-part-linked">
                          <CheckCircle2 size={15} /> Already linked to Mitra
                          product {candidate.linkedProductId}
                        </p>
                        {canPublish && (
                          <div className="master-part-link-row">
                            <label>
                              <input
                                type="checkbox"
                                checked={
                                  approvals[candidate.id]?.technical ?? false
                                }
                                onChange={(event) =>
                                  setApprovals({
                                    ...approvals,
                                    [candidate.id]: {
                                      technical: event.target.checked,
                                      publication:
                                        approvals[candidate.id]?.publication ??
                                        false,
                                    },
                                  })
                                }
                              />{' '}
                              Technical specifications and source reviewed
                            </label>
                            <label>
                              <input
                                type="checkbox"
                                checked={
                                  approvals[candidate.id]?.publication ?? false
                                }
                                onChange={(event) =>
                                  setApprovals({
                                    ...approvals,
                                    [candidate.id]: {
                                      technical:
                                        approvals[candidate.id]?.technical ??
                                        false,
                                      publication: event.target.checked,
                                    },
                                  })
                                }
                              />{' '}
                              Publication and media rights approved
                            </label>
                            <Button
                              type="button"
                              disabled={
                                syncAction.isPending ||
                                !approvals[candidate.id]?.technical ||
                                !approvals[candidate.id]?.publication
                              }
                              onClick={() =>
                                syncAction.mutate({
                                  path: `/products/catalogue-sync/publish/${candidate.id}`,
                                  body: {
                                    technicalReviewed: true,
                                    publicationApproved: true,
                                  },
                                })
                              }
                            >
                              Publish catalogue metadata
                            </Button>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="master-part-link-row">
                        <label>
                          <span>Find existing Mitra product</span>
                          <input
                            value={productSearch}
                            placeholder="Search product name, SKU or MPN"
                            onChange={(event) =>
                              setProductSearch(event.target.value)
                            }
                          />
                        </label>
                        <label>
                          <span>Select matching product</span>
                          <select
                            value={selectedProducts[candidate.id] ?? ''}
                            onChange={(event) =>
                              setSelectedProducts((current) => ({
                                ...current,
                                [candidate.id]: event.target.value,
                              }))
                            }
                          >
                            <option value="">Choose product…</option>
                            {(products.data?.items ?? []).map((product) => (
                              <option key={product.id} value={product.id}>
                                {product.name} · {product.sku}
                                {product.mpn ? ` · ${product.mpn}` : ''}
                              </option>
                            ))}
                          </select>
                        </label>
                        <Button
                          type="button"
                          disabled={
                            !canWrite ||
                            candidate.verificationStatus !== 'VERIFIED' ||
                            !selectedProducts[candidate.id] ||
                            linkCandidate.isPending
                          }
                          onClick={() =>
                            linkCandidate.mutate({
                              candidateId: candidate.id,
                              productId: selectedProducts[candidate.id],
                            })
                          }
                        >
                          Link verified data
                        </Button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="master-part-empty">
              <h3>No master part records yet</h3>
              <p>
                The library structure and staff search are ready. No external
                provider has been connected and no unverified products have been
                imported.
              </p>
            </div>
          )}
        </QueryGate>
        {(candidates.data?.total ?? 0) > 30 && (
          <nav className="store-pagination" aria-label="Candidate pages">
            <Button
              type="button"
              variant="secondary"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span>
              Page {page} of {Math.ceil((candidates.data?.total ?? 0) / 30)}
            </span>
            <Button
              type="button"
              variant="secondary"
              disabled={page * 30 >= (candidates.data?.total ?? 0)}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </nav>
        )}
      </section>
    </main>
  );
}
