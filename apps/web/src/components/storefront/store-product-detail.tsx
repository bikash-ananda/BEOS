"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Package, ShieldCheck } from "lucide-react";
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
  mpn: string | null;
  origin: string | null;
  imageUrl: string | null;
  specifications: Record<string, unknown> | null;
  unitPrice: string | number;
  currency: string;
  warrantyMonths: number | null;
}

export default function StoreProductDetail({ slug, lang }: { slug: string; lang: string }) {
  const product = useQuery({
    queryKey: ["public-catalogue-product", slug],
    queryFn: () => apiFetch<StoreProduct>(`/catalogue/products/${encodeURIComponent(slug)}`),
  });

  if (product.isPending) return <main className="store-page"><div className="store-state">Loading product details…</div></main>;
  if (product.isError) return <main className="store-page"><div className="store-state store-state-error"><p>This product is not available.</p><Link href={`/${lang}/store`}>Back to products</Link></div></main>;
  const item = product.data;
  const specs = Object.entries(item.specifications ?? {});

  return (
    <main className="store-page store-detail-page">
      <Link className="store-back-link" href={`/${lang}/store`}><ArrowLeft size={16} /> Back to products</Link>
      <div className="store-detail-grid">
        <div className="store-detail-image"><Package size={88} strokeWidth={1} /><span>{item.category}</span></div>
        <div className="store-detail-copy">
          <p className="store-eyebrow">{item.brand || item.manufacturer || item.productType}</p>
          <h1>{item.name}</h1>
          <p className="store-detail-model">{item.model ? `Model: ${item.model}` : `SKU: ${item.sku}`}{item.mpn ? ` · MPN: ${item.mpn}` : ""}</p>
          <strong className="store-detail-price">{new Intl.NumberFormat("en-NP", { style: "currency", currency: item.currency, maximumFractionDigits: 2 }).format(Number(item.unitPrice))}</strong>
          {item.description && <p className="store-detail-description">{item.description}</p>}
          <div className="store-detail-meta">
            {item.warrantyMonths != null && <span><ShieldCheck size={17} /> {item.warrantyMonths} month warranty</span>}
            {item.origin && <span>Country of origin: {item.origin}</span>}
          </div>
          <Link className="store-enquiry-button" href={`/${lang}/contact?product=${encodeURIComponent(item.name)}`}>Enquire about this product <ArrowRight size={17} /></Link>
          <p className="store-detail-note">For availability, bulk pricing and delivery details, contact our team.</p>
        </div>
      </div>
      {specs.length > 0 && <section className="store-specifications"><p className="store-eyebrow">TECHNICAL DATA</p><h2>Specifications</h2><dl>{specs.map(([key, value]) => <div key={key}><dt>{key.replace(/([A-Z])/g, " $1")}</dt><dd>{typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : JSON.stringify(value)}</dd></div>)}</dl></section>}
    </main>
  );
}
