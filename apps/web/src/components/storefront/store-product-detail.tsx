"use client";

import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Package, Plus, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { apiFetch, jsonBody } from "@/lib/api";
import { toast } from "sonner";
import { useQuoteCart } from "./store-cart";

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

interface EnquiryForm {
  name: string;
  email: string;
  company: string;
  country: string;
  message: string;
}

const emptyForm: EnquiryForm = {
  name: "",
  email: "",
  company: "",
  country: "Nepal",
  message: "",
};

export default function StoreProductDetail({
  slug,
  lang,
}: {
  slug: string;
  lang: string;
}) {
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState<EnquiryForm>(emptyForm);
  const { addItem } = useQuoteCart();
  const product = useQuery({
    queryKey: ["public-catalogue-product", slug],
    queryFn: () =>
      apiFetch<StoreProduct>(
        `/catalogue/products/${encodeURIComponent(slug)}`,
      ),
  });

  const enquiry = useMutation({
    mutationFn: (value: EnquiryForm) => {
      const item = product.data;
      if (!item) throw new Error("Product details are not available");
      const message = [
        `Product: ${item.name}`,
        `SKU: ${item.sku}`,
        `Model: ${item.model || "Not specified"}`,
        "",
        value.message.trim(),
      ].join("\n");
      return apiFetch<{ received: boolean }>("/public/enquiries", {
        method: "POST",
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
        <div className="store-state">Loading product details…</div>
      </main>
    );
  }
  if (product.isError) {
    return (
      <main className="store-page">
        <div className="store-state store-state-error">
          <p>This product is not available.</p>
          <Link href={`/${lang}/store`}>Back to products</Link>
        </div>
      </main>
    );
  }
  const item = product.data;
  const specs = Object.entries(item.specifications ?? {});

  return (
    <main className="store-page store-detail-page">
      <Link className="store-back-link" href={`/${lang}/store`}>
        <ArrowLeft size={16} /> Back to products
      </Link>
      <div className="store-detail-grid">
        <div className="store-detail-image">
          <Package size={88} strokeWidth={1} />
          <span>{item.category}</span>
        </div>
        <div className="store-detail-copy">
          <p className="store-eyebrow">
            {item.brand || item.manufacturer || item.productType}
          </p>
          <h1>{item.name}</h1>
          <p className="store-detail-model">
            {item.model ? `Model: ${item.model}` : `SKU: ${item.sku}`}
            {item.mpn ? ` · MPN: ${item.mpn}` : ""}
          </p>
          <strong className="store-detail-price">
            {new Intl.NumberFormat("en-NP", {
              style: "currency",
              currency: item.currency,
              maximumFractionDigits: 2,
            }).format(Number(item.unitPrice))}
          </strong>
          {item.description && (
            <p className="store-detail-description">{item.description}</p>
          )}
          <div className="store-detail-meta">
            {item.warrantyMonths != null && (
              <span>
                <ShieldCheck size={17} /> {item.warrantyMonths} month warranty
              </span>
            )}
            {item.origin && <span>Country of origin: {item.origin}</span>}
          </div>
          <div className="store-detail-actions">
            <button
              className="store-enquiry-button"
              type="button"
              onClick={() => {
                const accepted = addItem({
                  id: item.id,
                  sku: item.sku,
                  name: item.name,
                  slug: item.slug,
                  unitPrice: Number(item.unitPrice),
                  currency: item.currency,
                });
                if (accepted) toast.success("Product added to quote basket");
                else toast.error("The quote basket can contain up to 12 different products");
              }}
            >
              <Plus size={17} /> Add to quote basket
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
              Request product details <ArrowRight size={17} />
            </button>
          </div>
          <p className="store-detail-note">
            Ask about availability, bulk pricing and delivery details.
          </p>
        </div>
      </div>

      {enquiryOpen && (
        <section className="store-enquiry-panel" aria-labelledby="store-enquiry-title">
          {submitted ? (
            <div className="store-enquiry-success" role="status">
              <ShieldCheck size={30} />
              <h2 id="store-enquiry-title">Your enquiry has been received</h2>
              <p>Our team will review your product request and contact you.</p>
              <button type="button" onClick={() => setEnquiryOpen(false)}>
                Close
              </button>
            </div>
          ) : (
            <>
              <p className="store-eyebrow">PRODUCT ENQUIRY</p>
              <h2 id="store-enquiry-title">Request pricing and availability</h2>
              <p>Tell us how to reach you and what you need for this product.</p>
              <form onSubmit={submitEnquiry}>
                <div className="store-enquiry-grid">
                  <label>
                    Full name *
                    <input required minLength={2} maxLength={120} value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })} />
                  </label>
                  <label>
                    Email *
                    <input required type="email" maxLength={254} value={form.email}
                      onChange={(event) => setForm({ ...form, email: event.target.value })} />
                  </label>
                  <label>
                    Company
                    <input maxLength={160} value={form.company}
                      onChange={(event) => setForm({ ...form, company: event.target.value })} />
                  </label>
                  <label>
                    Country *
                    <input required minLength={2} maxLength={100} value={form.country}
                      onChange={(event) => setForm({ ...form, country: event.target.value })} />
                  </label>
                  <label className="store-enquiry-message">
                    Requirements / quantity *
                    <textarea required minLength={20} maxLength={3500} rows={4}
                      placeholder="Tell us the quantity, intended use or technical requirements."
                      value={form.message}
                      onChange={(event) => setForm({ ...form, message: event.target.value })} />
                  </label>
                </div>
                {enquiry.isError && (
                  <p className="store-enquiry-error" role="alert">
                    {enquiry.error.message || "Could not submit your enquiry. Please try again."}
                  </p>
                )}
                <div className="store-enquiry-actions">
                  <button type="button" className="store-enquiry-cancel" onClick={() => setEnquiryOpen(false)}>Cancel</button>
                  <button type="submit" className="store-enquiry-button" disabled={enquiry.isPending}>
                    {enquiry.isPending ? "Sending…" : "Send product enquiry"} <ArrowRight size={17} />
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      )}

      {specs.length > 0 && (
        <section className="store-specifications">
          <p className="store-eyebrow">TECHNICAL DATA</p>
          <h2>Specifications</h2>
          <dl>
            {specs.map(([key, value]) => (
              <div key={key}>
                <dt>{key.replace(/([A-Z])/g, " $1")}</dt>
                <dd>
                  {typeof value === "string" ||
                  typeof value === "number" ||
                  typeof value === "boolean"
                    ? String(value)
                    : JSON.stringify(value)}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </main>
  );
}
