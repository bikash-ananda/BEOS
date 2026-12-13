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
  const ne = lang === "ne";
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
          <p className="store-eyebrow">ne ? "मित्रा इलेक्ट्रोनिक्स · उत्पादन स्टोर" : "BIKASH ENGINEERING · PRODUCT STORE"</p>
          <h1>ne ? <>इन्जिनियरिङ कम्पोनेन्टहरू।<br /><span>वास्तविक प्रयोगका लागि तयार।</span></> : <>Engineering components.<br /><span>Built for real-world work.</span></></h1>
          <p>ne ? "बिकाश इन्जिनियरिङद्वारा छनोट तथा विकास गरिएका इलेक्ट्रोनिक कम्पोनेन्ट, उपकरण र इन्जिनियरिङ सामग्री हेर्नुहोस्।" : "Explore electronic components, devices and engineering equipment selected and developed by Bikash Engineering."</p>
          <a className="store-hero-link" href="#store-catalogue">ne ? "उत्पादनहरू हेर्नुहोस्" : "Explore products" <ArrowRight size={17} /></a>
        </div>
        <div className="store-hero-art" aria-hidden="true">
          <div className="store-orbit store-orbit-one" />
          <div className="store-orbit store-orbit-two" />
          <div className="store-chip"><Package size={74} strokeWidth={1.1} /></div>
          <span className="store-art-tag">नेपालमा इन्जिनियर गरिएको</span>
        </div>
      </div>

      <div className="store-trust-row">
        <span><ShieldCheck size={17} /> ne ? "विश्वसनीय स्रोत र गुणस्तर जाँच" : "Genuine sourcing & quality checks"</span>
        <span>ne ? "प्राविधिक उत्पादन सहयोग" : "Technical product support"</span>
        <span>ne ? "थोक तथा परियोजना सोधपुछ स्वागत छ" : "Bulk & project enquiries welcome"</span>
      </div>

      <section className="store-catalogue" id="store-catalogue">
        <header className="store-catalogue-heading">
          <div><p className="store-eyebrow">ne ? "हाम्रो क्याटलग" : "OUR CATALOGUE"</p><h2>ne ? "आवश्यक कम्पोनेन्ट खोज्नुहोस्" : "Find the right component"</h2><p>ne ? "बिकाश इन्जिनियरिङमा उपलब्ध उत्पादनहरू खोज्नुहोस्।" : "Browse products available from Bikash Engineering."</p></div>
          <div className="store-filters">
            <label className="store-search"><Search size={18} /><span className="sr-only">Search products</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ne ? "उत्पादन, ब्रान्ड वा मोडेल खोज्नुहोस्" : "Search products, brands or models"" /></label>
            <label className="sr-only" htmlFor="store-category">Filter category</label>
            <select id="store-category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">ne ? "सबै वर्ग" : "All categories"</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
          </div>
        </header>

        {catalogue.isPending ? <div className="store-state">ne ? "उत्पादन सूची लोड हुँदैछ…" : "Loading product catalogue…"</div> : catalogue.isError ? (
          <div className="store-state store-state-error"><p>ne ? "अहिले उत्पादन सूची लोड गर्न सकिएन।" : "We could not load the catalogue right now."</p><button type="button" onClick={() => void catalogue.refetch()}>ne ? "पुनः प्रयास गर्नुहोस्" : "Try again"</button></div>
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
                      <div className="store-product-footer"><strong>{new Intl.NumberFormat("en-NP", { style: "currency", currency: product.currency, maximumFractionDigits: 2 }).format(Number(product.unitPrice))}</strong><span>ne ? "विवरण हेर्नुहोस्" : "View details" <ArrowRight size={15} /></span></div>
                    </div>
                  </Link>
                  <button type="button" className="store-add-to-quote" onClick={() => {
                    const accepted = addItem({ id: product.id, sku: product.sku, name: product.name, slug: product.slug, unitPrice: Number(product.unitPrice), currency: product.currency });
                    if (accepted) toast.success(`${product.name} ne ? "कोटेसन सूचीमा थपियो" : "added to quote basket"`);
                    else toast.error("ne ? "कोटेसन सूचीमा बढीमा ८ फरक उत्पादन राख्न सकिन्छ" : "The quote basket can contain up to 8 different products"");
                  }}><Plus size={15} /> ne ? "कोटेसनमा थप्नुहोस्" : "Add to quote"</button>
                </article>
              ))}
            </div>
            <p className="store-results-count">ne ? `${catalogue.data.items.length} मध्ये ${catalogue.data.total} प्रकाशित उत्पादन देखाइँदैछ` : `Showing ${catalogue.data.items.length} of ${catalogue.data.total} published products`</p>
          </>
        ) : <div className="store-state"><Package size={28} /><p>ne ? "यो खोजसँग मिल्ने प्रकाशित उत्पादन हाल उपलब्ध छैन।" : "No published products match this search yet."</p><button type="button" onClick={() => { setSearch(""); setCategory(""); }}>ne ? "फिल्टर हटाउनुहोस्" : "Clear filters"</button></div>}
      </section>
      <section className="store-bulk-cta"><div><p className="store-eyebrow">ne ? "परियोजना तथा थोक अर्डर" : "PROJECTS & BULK ORDERS"</p><h2>ne ? "विशेष कन्फिगरेसन वा धेरै परिमाण चाहिन्छ?" : "Need a custom configuration or a larger quantity?"</h2><p>ne ? "परियोजना आपूर्ति, कस्टम उपकरण र प्राविधिक आवश्यकताबारे हाम्रो इन्जिनियरिङ तथा बिक्री टोलीसँग कुरा गर्नुहोस्।" : "Talk to our engineering and sales team about project supply, custom devices and technical requirements."</p></div><Link href={`/${lang}/contact`}>ne ? "सोधपुछ पठाउनुहोस्" : "Send an enquiry" <ArrowRight size={17} /></Link></section>
    </section>
  );
}
