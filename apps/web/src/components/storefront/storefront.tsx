"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Package, Plus, Search, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useQuoteCart } from "./store-cart";
import { apiFetch } from "@/lib/api";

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
  unitPrice: string | number;
  currency: string;
  warrantyMonths: number | null;
}
interface StoreProductPage {
  items: StoreProduct[];
  total: number;
  page: number;
  limit: number;
}

export default function Storefront({ lang }: { lang: string }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const { addItem } = useQuoteCart();
  const deferredSearch = useDeferredValue(search);
  const catalogue = useQuery({
    queryKey: ["public-catalogue", deferredSearch, category],
    queryFn: () => {
      const params = new URLSearchParams({ page: "1", limit: "48" });
      if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
      if (category) params.set("category", category);
      return apiFetch<StoreProductPage>(`/catalogue/products?${params.toString()}`);
    },
  });
  const categories = Array.from(new Set(catalogue.data?.items.map((item) => item.category) ?? [])).sort();

  return (
    <section className="store-page">
      <div className="store-hero">
        <div className="store-hero-copy">
          <p className="store-eyebrow">BIKASH ENGINEERING · PRODUCT STORE</p>
          <h1>Engineering components.<br /><span>Built for real-world work.</span></h1>
          <p>Explore electronic components, devices and engineering equipment selected and developed by Bikash Engineering.</p>
          <a className="store-hero-link" href="#store-catalogue">Explore products <ArrowRight size={17} /></a>
        </div>
        <div className="store-hero-art" aria-hidden="true">
          <div className="store-orbit store-orbit-one" />
          <div className="store-orbit store-orbit-two" />
          <div className="store-chip"><Package size={74} strokeWidth={1.1} /></div>
          <span className="store-art-tag">ENGINEERED IN NEPAL</span>
        </div>
      </div>

      <div className="store-trust-row">
        <span><ShieldCheck size={17} /> Genuine sourcing & quality checks</span>
        <span>Technical product support</span>
        <span>Bulk & project enquiries welcome</span>
      </div>

      <section className="store-catalogue" id="store-catalogue">
        <header className="store-catalogue-heading">
          <div><p className="store-eyebrow">OUR CATALOGUE</p><h2>Find the right component</h2><p>Browse products available from Bikash Engineering.</p></div>
          <div className="store-filters">
            <label className="store-search"><Search size={18} /><span className="sr-only">Search products</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products, brands or models" /></label>
            <label className="sr-only" htmlFor="store-category">Filter category</label>
            <select id="store-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
          </div>
        </header>

        {catalogue.isPending ? <div className="store-state">Loading product catalogue…</div> : catalogue.isError ? (
          <div className="store-state store-state-error"><p>We could not load the catalogue right now.</p><button type="button" onClick={() => void catalogue.refetch()}>Try again</button></div>
        ) : catalogue.data?.items.length ? (
          <>
            <div className="store-product-grid">
              {catalogue.data.items.map((product) => (
                <article className="store-product-card" key={product.id}>
                  <Link className="store-product-card-link" href={`/${lang}/store/${product.slug}`}>
                    <div className="store-product-image">
                      {product.imageUrl ? <img src={product.imageUrl} alt={product.name} loading="lazy" /> : <Package size={42} strokeWidth={1.2} />}
                      <span>{product.category}</span>
                    </div>
                    <div className="store-product-body">
                      <p className="store-product-brand">{product.brand || product.manufacturer || product.productType}</p>
                      <h3>{product.name}</h3>
                      <p className="store-product-model">{product.model || product.sku}</p>
                      <div className="store-product-footer"><strong>{new Intl.NumberFormat("en-NP", { style: "currency", currency: product.currency, maximumFractionDigits: 2 }).format(Number(product.unitPrice))}</strong><span>View details <ArrowRight size={15} /></span></div>
                    </div>
                  </Link>
                  <button type="button" className="store-add-to-quote" onClick={() => {
                    const accepted = addItem({ id: product.id, sku: product.sku, name: product.name, slug: product.slug, unitPrice: Number(product.unitPrice), currency: product.currency });
                    if (accepted) toast.success(`${product.name} added to quote basket`);
                    else toast.error("The quote basket can contain up to 12 different products");
                  }}><Plus size={15} /> Add to quote</button>
                </article>
              ))}
            </div>
            <p className="store-results-count">Showing {catalogue.data.items.length} of {catalogue.data.total} published products</p>
          </>
        ) : <div className="store-state"><Package size={28} /><p>No published products match this search yet.</p><button type="button" onClick={() => { setSearch(""); setCategory(""); }}>Clear filters</button></div>}
      </section>
      <section className="store-bulk-cta"><div><p className="store-eyebrow">PROJECTS & BULK ORDERS</p><h2>Need a custom configuration or a larger quantity?</h2><p>Talk to our engineering and sales team about project supply, custom devices and technical requirements.</p></div><Link href={`/${lang}/contact`}>Send an enquiry <ArrowRight size={17} /></Link></section>
    </section>
  );
}
