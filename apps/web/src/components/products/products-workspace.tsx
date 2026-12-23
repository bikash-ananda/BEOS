"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, Package, Plus, Search } from "lucide-react";
import { useDeferredValue, useState, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, EmptyState, PermissionState, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";
import { ProductDocumentsPanel } from "./product-documents-panel";

type ProductType = "Component" | "Module" | "Assembly" | "Device" | "Equipment" | "Accessory" | "Project" | "Kit" | "Software" | "Service";
type ProductSource = "COMPANY_MANUFACTURED" | "IN_HOUSE_ASSEMBLED" | "IMPORTED" | "AUTHORIZED_BRAND" | "SERVICE";
interface Product {
  id: string;
  sku: string;
  name: string;
  nameNe: string | null;
  slug: string | null;
  description: string | null;
  descriptionNe: string | null;
  category: string;
  categoryNe: string | null;
  productSource: ProductSource | null;
  productType: ProductType;
  brand: string | null;
  manufacturer: string | null;
  model: string | null;
  mpn: string | null;
  origin: string | null;
  imageUrl: string | null;
  imageSourceName: string | null;
  imageSourceUrl: string | null;
  imageAttribution: string | null;
  specifications: Record<string, unknown> | null;
  unitPrice: string | number;
  costPrice?: string | number | null;
  currency: string;
  warrantyMonths: number | null;
  reorderLevel: number;
  isActive: boolean;
  isPublished: boolean;
  updatedAt: string;
}
interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  limit: number;
}
interface ProductForm {
  sku: string;
  name: string;
  nameNe: string;
  description: string;
  descriptionNe: string;
  category: string;
  categoryNe: string;
  productSource: ProductSource | "";
  productType: ProductType;
  brand: string;
  manufacturer: string;
  model: string;
  mpn: string;
  origin: string;
  imageUrl: string;
  imageSourceName: string;
  imageSourceUrl: string;
  imageAttribution: string;
  specifications: string;
  unitPrice: string;
  costPrice: string;
  currency: "NPR" | "USD" | "EUR" | "INR";
  warrantyMonths: string;
  reorderLevel: string;
}
const blank: ProductForm = {
  sku: "", name: "", nameNe: "", description: "", descriptionNe: "", category: "", categoryNe: "", productSource: "", productType: "Component",
  brand: "", manufacturer: "", model: "", mpn: "", origin: "Nepal",
  imageUrl: "", imageSourceName: "", imageSourceUrl: "", imageAttribution: "", specifications: "{}", unitPrice: "", costPrice: "",
  currency: "NPR", warrantyMonths: "", reorderLevel: "10",
};
const productTypes: ProductType[] = ["Component", "Module", "Assembly", "Device", "Equipment", "Accessory", "Project", "Kit", "Software", "Service"];
const productSources: { value: ProductSource; label: string }[] = [
  { value: "COMPANY_MANUFACTURED", label: "Company manufactured" },
  { value: "IN_HOUSE_ASSEMBLED", label: "Assembled in-house" },
  { value: "IMPORTED", label: "Imported" },
  { value: "AUTHORIZED_BRAND", label: "Authorized brand" },
  { value: "SERVICE", label: "Engineering service" },
];

function toForm(product: Product): ProductForm {
  return {
    sku: product.sku, name: product.name, nameNe: product.nameNe ?? "",
    description: product.description ?? "", descriptionNe: product.descriptionNe ?? "",
    category: product.category, categoryNe: product.categoryNe ?? "",
    productSource: product.productSource ?? "", productType: product.productType,
    brand: product.brand ?? "", manufacturer: product.manufacturer ?? "",
    model: product.model ?? "", mpn: product.mpn ?? "", origin: product.origin ?? "",
    imageUrl: product.imageUrl ?? "",
    imageSourceName: product.imageSourceName ?? "",
    imageSourceUrl: product.imageSourceUrl ?? "",
    imageAttribution: product.imageAttribution ?? "",
    specifications: JSON.stringify(product.specifications ?? {}, null, 2),
    unitPrice: String(product.unitPrice), costPrice: product.costPrice == null ? '' : String(product.costPrice),
    currency: product.currency as ProductForm["currency"],
    warrantyMonths: product.warrantyMonths == null ? "" : String(product.warrantyMonths),
    reorderLevel: String(product.reorderLevel),
  };
}

export default function ProductsWorkspace() {
  const user = useSession();
  const client = useQueryClient();
  const canRead = user.permissions.includes("products.read");
  const canWrite = user.permissions.includes("products.write");
  const canManage = user.permissions.includes("products.manage");
  const canManageCatalogue = user.permissions.includes("products.catalogue.manage");
  const canReadCost = user.permissions.includes("accounting.read");
  const canWriteCost = user.permissions.includes("accounting.write");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [documentsFor, setDocumentsFor] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(blank);
  const deferredSearch = useDeferredValue(search);

  const products = useQuery({
    queryKey: ["products", page, deferredSearch],
    enabled: canRead,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
      return apiFetch<ProductPage>(`/products?${params.toString()}`);
    },
  });

  const save = useMutation({
    mutationFn: (value: ProductForm) => {
      let specifications: Record<string, unknown>;
      try {
        const parsed: unknown = JSON.parse(value.specifications || "{}");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          throw new Error("Specifications must be a JSON object");
        }
        specifications = parsed as Record<string, unknown>;
      } catch {
        throw new Error("Enter valid JSON object in technical specifications");
      }
      const body = {
        sku: value.sku.trim(), name: value.name.trim(),
        nameNe: value.nameNe.trim(),
        description: value.description.trim() || undefined,
        descriptionNe: value.descriptionNe.trim(),
        category: value.category.trim(),
        categoryNe: value.categoryNe.trim(),
        productSource: value.productSource || undefined,
        productType: value.productType,
        brand: value.brand.trim() || undefined,
        manufacturer: value.manufacturer.trim() || undefined,
        model: value.model.trim() || undefined, mpn: value.mpn.trim() || undefined,
        origin: value.origin.trim() || undefined, imageUrl: value.imageUrl.trim() || undefined,
        imageSourceName: value.imageSourceName.trim() || undefined,
        imageSourceUrl: value.imageSourceUrl.trim() || undefined,
        imageAttribution: value.imageAttribution.trim() || undefined,
        specifications, unitPrice: Number(value.unitPrice),
        ...(canWriteCost && value.costPrice.trim() ? { costPrice: Number(value.costPrice) } : {}),
        currency: value.currency,
        warrantyMonths: value.warrantyMonths ? Number(value.warrantyMonths) : undefined,
        reorderLevel: Number(value.reorderLevel || 0),
      };
      return editing
        ? apiFetch<Product>(`/products/${editing.id}`, { method: "PATCH", ...jsonBody(body) })
        : apiFetch<Product>("/products", { method: "POST", ...jsonBody(body) });
    },
    onSuccess: async () => {
      toast.success(editing ? "Product updated" : "Product created");
      setEditing(null); setShowForm(false); setForm(blank);
      await client.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const activation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      apiFetch<Product>(`/products/${id}/active`, {
        method: "PATCH",
        ...jsonBody({ isActive }),
      }),
    onSuccess: async (_, variables) => {
      toast.success(variables.isActive ? "Product activated as draft" : "Product deactivated and unpublished");
      await client.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const publication = useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      apiFetch<Product>(`/products/${id}/${publish ? "publish" : "unpublish"}`, { method: "POST" }),
    onSuccess: async (_, variables) => {
      toast.success(variables.publish ? "Product published" : "Product removed from storefront");
      await client.invalidateQueries({ queryKey: ["products"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function openCreate() { setEditing(null); setForm(blank); setShowForm(true); }
  function openEdit(product: Product) { setEditing(product); setForm(toForm(product)); setShowForm(true); }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); save.mutate(form); }
  const totalPages = Math.max(1, Math.ceil((products.data?.total ?? 0) / 25));

  if (!canRead) {
    return <main className="workspace-page"><PermissionState>Your role does not include access to the product catalogue.</PermissionState></main>;
  }

  return (
    <main className="workspace-page customers-page products-page">
      <section className="page-heading">
        <div>
          <p className="rail-label">MITRA / Commerce</p>
          <h1>Product catalogue</h1>
          <p>Manage Bikash Engineering products, components and equipment for sales and the public store.</p>
        </div>
        <div className="products-heading-actions"><Link href="/products/master-library" className="master-library-back">Manufacturer master library</Link>{canWrite && <Button onClick={openCreate}><Plus /> Add product</Button>}</div>
      </section>

      <section className="scope-register customer-register" aria-labelledby="products-register-heading">
        <header className="customer-register-header">
          <div>
            <h2 id="products-register-heading">Product register</h2>
            <p>{products.data?.total ?? 0} catalogue records</p>
          </div>
          <label className="customer-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search products</span>
            <input type="search" value={search} placeholder="Search SKU, name, brand or model"
              onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
          </label>
        </header>

        <QueryGate queries={[products]} label="Products">
          {products.data?.items.length ? (
            <div className="customer-table-wrap">
              <table className="customer-table products-table">
                <thead><tr><th>Product</th><th>SKU / Model</th><th>Category</th><th>Price</th><th>Storefront</th><th><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {products.data.items.map((product) => (
                    <tr key={product.id}>
                      <td><strong>{product.name}</strong><small>{[product.brand, product.manufacturer].filter(Boolean).join(" · ") || product.productType}</small></td>
                      <td><strong>{product.sku}</strong><small>{[product.model, product.mpn].filter(Boolean).join(" / ") || "—"}</small></td>
                      <td>{product.category}<small>{product.productType}</small></td>
                      <td>{new Intl.NumberFormat("en-NP", { style: "currency", currency: product.currency, maximumFractionDigits: 2 }).format(Number(product.unitPrice))}</td>
                      <td><span className={`customer-status ${product.isPublished && product.isActive ? "customer-status-active" : "customer-status-inactive"}`}>{!product.isActive ? "Inactive" : product.isPublished ? "Published" : "Draft"}</span></td>
                      <td className="customer-actions">
                        {canWrite && <Button type="button" variant="quiet" onClick={() => openEdit(product)}>Edit</Button>}
                        <Button type="button" variant="quiet" onClick={() => setDocumentsFor(product)}><FileText /> Documents</Button>
                        {canManageCatalogue && product.isActive && <Button type="button" variant="quiet" disabled={publication.isPending} onClick={() => publication.mutate({ id: product.id, publish: !product.isPublished })}>{product.isPublished ? "Unpublish" : "Publish"}</Button>}
                        {canManageCatalogue && <Button type="button" variant="quiet" disabled={activation.isPending} onClick={() => activation.mutate({ id: product.id, isActive: !product.isActive })}>{product.isActive ? "Deactivate" : "Activate"}</Button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <footer className="customer-pagination">
                <span>Page {page} of {totalPages}</span>
                <div>
                  <Button type="button" variant="secondary" disabled={page <= 1 || products.isFetching} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button>
                  <Button type="button" variant="secondary" disabled={page >= totalPages || products.isFetching} onClick={() => setPage((value) => value + 1)}>Next</Button>
                </div>
              </footer>
            </div>
          ) : (
            <EmptyState title="No products found">{search ? "Try a different search." : canWrite ? "Add the first product to start building the catalogue." : "Products will appear here when available."}</EmptyState>
          )}
        </QueryGate>
      </section>

      {documentsFor && <ProductDocumentsPanel product={documentsFor} onClose={() => setDocumentsFor(null)} />}

      {canWrite && showForm && (
        <div className="customer-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) { setEditing(null); setShowForm(false); setForm(blank); }
        }}>
          <section className="customer-modal products-modal" role="dialog" aria-modal="true" aria-labelledby="product-form-title">
            <header>
              <div><span className="customer-modal-icon"><Package /></span><div><h2 id="product-form-title">{editing ? "Edit product" : "Add product"}</h2><p>Catalogue information and commercial details.</p></div></div>
              <button type="button" className="customer-modal-close" aria-label="Close" onClick={() => { setEditing(null); setShowForm(false); setForm(blank); }}>×</button>
            </header>
            <form onSubmit={submit}>
              <div className="customer-form-grid products-form-grid">
                <label>SKU *<input required maxLength={80} value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></label>
                <label>Product name (English) *<input required minLength={2} maxLength={180} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
                <label>Product name (Nepali)<input minLength={2} maxLength={180} value={form.nameNe} onChange={(e) => setForm({ ...form, nameNe: e.target.value })} /></label>
                <label>Category (English) *<input required maxLength={100} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Sensors, controllers, tools…" /></label>
                <label>Category (Nepali)<input maxLength={100} value={form.categoryNe} onChange={(e) => setForm({ ...form, categoryNe: e.target.value })} placeholder="सेन्सर, कन्ट्रोलर, उपकरण…" /></label>
                <label>Product type<select value={form.productType} onChange={(e) => setForm({ ...form, productType: e.target.value as ProductType })}>{productTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
                <label>Product source<select value={form.productSource} onChange={(e) => setForm({ ...form, productSource: e.target.value as ProductSource | "" })}><option value="">Not classified</option>{productSources.map((source) => <option key={source.value} value={source.value}>{source.label}</option>)}</select></label>
                <label>Brand<input maxLength={120} value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></label>
                <label>Manufacturer<input maxLength={120} value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} /></label>
                <label>Model<input maxLength={120} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} /></label>
                <label>MPN / Part number<input maxLength={120} value={form.mpn} onChange={(e) => setForm({ ...form, mpn: e.target.value })} /></label>
                <label>Country of origin<input maxLength={100} value={form.origin} onChange={(e) => setForm({ ...form, origin: e.target.value })} /></label>
                <label>Official image URL (HTTPS)<input type="url" placeholder="https://manufacturer-cdn.example/product.jpg" maxLength={2000} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} /><small>Use an official manufacturer or company-hosted image link. Images are displayed from the source and are not uploaded to this server.</small></label>
                <label>Image source / manufacturer name<input maxLength={120} placeholder="e.g. Espressif Systems" value={form.imageSourceName} onChange={(e) => setForm({ ...form, imageSourceName: e.target.value })} /></label>
                <label>Official product/source page URL (HTTPS)<input type="url" maxLength={2000} placeholder="https://www.manufacturer.com/product-page" value={form.imageSourceUrl} onChange={(e) => setForm({ ...form, imageSourceUrl: e.target.value })} /><small>Used for source verification and attribution. Publishing with an image requires this source information.</small></label>
                <label>Image attribution / licence note<input maxLength={500} placeholder="Attribution or licence terms, if required" value={form.imageAttribution} onChange={(e) => setForm({ ...form, imageAttribution: e.target.value })} /></label>
                <label>Sale price *<input required type="number" min="0" step="0.01" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} /></label>
                {canWriteCost && <label>Cost price (internal)<input type="number" min="0" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} /></label>}
                {!canWriteCost && canReadCost && editing && <label>Cost price (read-only)<input type="text" value={form.costPrice || "Not entered"} readOnly /></label>}
                <label>Currency<select value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value as ProductForm["currency"] })}><option value="NPR">NPR</option><option value="USD">USD</option><option value="INR">INR</option><option value="EUR">EUR</option></select></label>
                <label>Warranty (months)<input type="number" min="0" max="600" value={form.warrantyMonths} onChange={(e) => setForm({ ...form, warrantyMonths: e.target.value })} /></label>
                <label>Reorder level<input type="number" min="0" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: e.target.value })} /></label>
                <label className="customer-address">Description (English)<textarea rows={3} maxLength={5000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
                <label className="customer-address">Description (Nepali)<textarea rows={3} maxLength={5000} value={form.descriptionNe} onChange={(e) => setForm({ ...form, descriptionNe: e.target.value })} /></label>
                <label className="customer-address">Technical specifications (JSON)<textarea rows={4} value={form.specifications} onChange={(e) => setForm({ ...form, specifications: e.target.value })} spellCheck={false} /></label>
              </div>
              <footer>
                <Button type="button" variant="secondary" onClick={() => { setEditing(null); setShowForm(false); setForm(blank); }}>Cancel</Button>
                <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : editing ? "Save changes" : "Create product"}</Button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
