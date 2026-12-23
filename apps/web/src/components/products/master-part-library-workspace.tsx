"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, ExternalLink, Search } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, PermissionState, QueryGate } from "@/components/ui";
import { apiFetch } from "@/lib/api";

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
  sourceUrl: string | null;
  licenceStatus: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED" | "LINKED";
  reviewNotes: string | null;
  linkedProductId: string | null;
};
type CandidatePage = { items: Candidate[]; total: number; page: number; limit: number };
type Product = { id: string; sku: string; name: string; manufacturer: string | null; mpn: string | null };

export default function MasterPartLibraryWorkspace() {
  const session = useSession();
  const client = useQueryClient();
  const canRead = session.permissions.includes("products.read");
  const canWrite = session.permissions.includes("products.write");
  const canManage = session.permissions.includes("products.manage");
  const [search, setSearch] = useState("");
  const [productSearch, setProductSearch] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<Record<string, string>>({});
  const deferredSearch = useDeferredValue(search);
  const deferredProductSearch = useDeferredValue(productSearch);

  const candidates = useQuery({
    queryKey: ["master-part-candidates", deferredSearch],
    enabled: canRead,
    queryFn: () => {
      const params = new URLSearchParams({ page: "1", limit: "30" });
      if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
      return apiFetch<CandidatePage>(`/products/master-library?${params.toString()}`);
    },
  });

  const products = useQuery({
    queryKey: ["master-library-product-targets", deferredProductSearch],
    enabled: canRead && deferredProductSearch.trim().length >= 2,
    queryFn: () => {
      const params = new URLSearchParams({ page: "1", limit: "30", search: deferredProductSearch.trim() });
      return apiFetch<{ items: Product[]; total: number }>(`/products?${params.toString()}`);
    },
  });

  const reviewCandidate = useMutation({
    mutationFn: ({ candidateId, status }: { candidateId: string; status: "VERIFIED" | "REJECTED" }) =>
      apiFetch(`/products/master-library/${candidateId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }),
    onSuccess: async () => {
      toast.success("Master part review saved");
      await client.invalidateQueries({ queryKey: ["master-part-candidates"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const linkCandidate = useMutation({
    mutationFn: ({ candidateId, productId }: { candidateId: string; productId: string }) =>
      apiFetch<{ candidateId: string; productId: string; imageApplied: boolean }>(
        `/products/master-library/${candidateId}/link`,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) },
      ),
    onSuccess: async (result) => {
      toast.success(result.imageApplied
        ? "Master data linked; licensed manufacturer image added"
        : "Master data linked to the selected product");
      await Promise.all([
        client.invalidateQueries({ queryKey: ["master-part-candidates"] }),
        client.invalidateQueries({ queryKey: ["products"] }),
      ]);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (!canRead) {
    return <main className="workspace-page"><PermissionState>Your role does not include access to the product catalogue.</PermissionState></main>;
  }

  return (
    <main className="workspace-page customers-page products-page">
      <section className="page-heading">
        <div>
          <p className="rail-label">MITRA / Commerce / Product data</p>
          <h1>Manufacturer master library</h1>
          <p>Search verified manufacturer part records and link their technical data to an existing Mitra product. Stock and prices are never changed here.</p>
        </div>
        <Link href="/products" className="master-library-back"><ArrowLeft size={16} /> Product catalogue</Link>
      </section>

      <section className="scope-register customer-register">
        <header className="customer-register-header">
          <div>
            <h2>Master part candidates</h2>
            <p>{candidates.data?.total ?? 0} matching records · Pending records require review before linking.</p>
          </div>
          <label className="customer-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search manufacturer, MPN or component</span>
            <input type="search" value={search} placeholder="Search manufacturer, MPN, model or component"
              onChange={(event) => setSearch(event.target.value)} />
          </label>
        </header>

        <QueryGate queries={[candidates]} label="Master part library">
          {candidates.data?.items.length ? (
            <div className="master-part-list">
              {candidates.data.items.map((candidate) => (
                <article className="master-part-card" key={candidate.id}>
                  <div className="master-part-visual">
                    {candidate.imageUrl
                      ? <img src={candidate.imageUrl} alt={candidate.name} loading="lazy" />
                      : <div className="master-part-no-image">No verified image</div>}
                  </div>
                  <div className="master-part-content">
                    <div className="master-part-heading">
                      <div>
                        <h3>{candidate.name}</h3>
                        <p>{candidate.manufacturer}{candidate.brand ? ` · ${candidate.brand}` : ""} · {candidate.category}</p>
                      </div>
                      <span className={`customer-status ${candidate.verificationStatus === "VERIFIED" ? "customer-status-active" : "customer-status-inactive"}`}>
                        {candidate.verificationStatus}
                      </span>
                    </div>
                    <p className="master-part-mpn">MPN: <strong>{candidate.mpn}</strong>{candidate.model ? ` · Model: ${candidate.model}` : ""}</p>
                    {candidate.description && <p>{candidate.description}</p>}
                    {candidate.specifications && (
                      <dl className="master-part-specs">
                        {Object.entries(candidate.specifications).slice(0, 8).map(([key, value]) => (
                          <div key={key}><dt>{key}</dt><dd>{typeof value === "string" ? value : JSON.stringify(value)}</dd></div>
                        ))}
                      </dl>
                    )}
                    <div className="master-part-meta">
                      <span>Provider: {candidate.sourceProvider}</span>
                      <span>Image rights: {candidate.licenceStatus}</span>
                      {candidate.datasheetUrl && <a href={candidate.datasheetUrl} target="_blank" rel="noreferrer">Datasheet <ExternalLink size={13} /></a>}
                      {candidate.sourceUrl && <a href={candidate.sourceUrl} target="_blank" rel="noreferrer">Internal source record <ExternalLink size={13} /></a>}
                    </div>
                    {candidate.verificationStatus === "PENDING" && candidate.reviewNotes && <p className="master-part-review-note">{candidate.reviewNotes}</p>}
                    {candidate.verificationStatus === "PENDING" && canManage && (
                      <div className="master-part-review-actions">
                        <Button type="button" variant="secondary" disabled={reviewCandidate.isPending}
                          onClick={() => reviewCandidate.mutate({ candidateId: candidate.id, status: "REJECTED" })}>Reject candidate</Button>
                        <Button type="button" disabled={reviewCandidate.isPending}
                          onClick={() => reviewCandidate.mutate({ candidateId: candidate.id, status: "VERIFIED" })}>Verify exact part</Button>
                      </div>
                    )}
                    {candidate.verificationStatus === "LINKED" ? (
                      <p className="master-part-linked"><CheckCircle2 size={15} /> Already linked to Mitra product {candidate.linkedProductId}</p>
                    ) : (
                      <div className="master-part-link-row">
                        <label>
                          <span>Find existing Mitra product</span>
                          <input value={productSearch} placeholder="Search product name, SKU or MPN"
                            onChange={(event) => setProductSearch(event.target.value)} />
                        </label>
                        <label>
                          <span>Select matching product</span>
                          <select value={selectedProducts[candidate.id] ?? ""}
                            onChange={(event) => setSelectedProducts((current) => ({ ...current, [candidate.id]: event.target.value }))}>
                            <option value="">Choose product…</option>
                            {(products.data?.items ?? []).map((product) => (
                              <option key={product.id} value={product.id}>{product.name} · {product.sku}{product.mpn ? ` · ${product.mpn}` : ""}</option>
                            ))}
                          </select>
                        </label>
                        <Button type="button" disabled={!canWrite || candidate.verificationStatus !== "VERIFIED" || !selectedProducts[candidate.id] || linkCandidate.isPending}
                          onClick={() => linkCandidate.mutate({ candidateId: candidate.id, productId: selectedProducts[candidate.id] })}>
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
              <p>The library structure and staff search are ready. No external provider has been connected and no unverified products have been imported.</p>
            </div>
          )}
        </QueryGate>
      </section>
    </main>
  );
}
