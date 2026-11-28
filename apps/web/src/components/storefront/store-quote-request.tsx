"use client";

import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Minus, Plus, Send, ShoppingBasket, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { apiFetch, jsonBody } from "@/lib/api";
import { useQuoteCart } from "./store-cart";

interface QuoteForm {
  name: string;
  email: string;
  company: string;
  country: string;
  message: string;
}
const initialForm: QuoteForm = {
  name: "",
  email: "",
  company: "",
  country: "Nepal",
  message: "",
};

export default function StoreQuoteRequest({ lang }: { lang: string }) {
  const { items, setQuantity, removeItem, clear } = useQuoteCart();
  const [form, setForm] = useState(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);

  const request = useMutation({
    mutationFn: (value: QuoteForm) => {
      const productLines = items.map((item) =>
        `- ${item.name} | SKU: ${item.sku} | Quantity: ${item.quantity}`,
      );
      const message = [
        "PRODUCT QUOTATION REQUEST",
        ...productLines,
        "",
        "Customer requirements:",
        value.message.trim(),
      ].join("\n");
      if (message.length > 4000) {
        throw new Error("Please shorten your requirements or reduce the number of basket items.");
      }
      return apiFetch<{ received: boolean }>("/public/enquiries", {
        method: "POST",
        ...jsonBody({
          name: value.name.trim(),
          email: value.email.trim(),
          company: value.company.trim() || undefined,
          country: value.country.trim(),
          need: `Quotation for ${items.length} product types`,
          message,
          lang,
        }),
      });
    },
    onSuccess: () => {
      clear();
      setForm(initialForm);
      setSubmitted(true);
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length) request.mutate(form);
  }

  return (
    <main className="store-page store-quote-page">
      <Link className="store-back-link" href={`/${lang}/store`}><ArrowLeft size={16} /> Continue browsing</Link>
      <header className="store-quote-heading">
        <p className="store-eyebrow">B2B & B2C SALES</p>
        <h1>Request a quotation</h1>
        <p>Choose products and quantities. Our sales team will review your request and confirm availability and pricing.</p>
      </header>

      {submitted ? (
        <section className="store-state store-quote-success" role="status">
          <Send size={32} />
          <h2>Quotation request received</h2>
          <p>Your request has been sent to Bikash Engineering. Our team will contact you using the details provided.</p>
          <Link className="store-enquiry-button" href={`/${lang}/store`}>Continue shopping <ArrowRight size={17} /></Link>
        </section>
      ) : items.length === 0 ? (
        <section className="store-state store-quote-empty">
          <ShoppingBasket size={36} />
          <h2>Your quotation basket is empty</h2>
          <p>Add products from our catalogue to request pricing in one go.</p>
          <Link className="store-enquiry-button" href={`/${lang}/store`}>Browse products <ArrowRight size={17} /></Link>
        </section>
      ) : (
        <div className="store-quote-layout">
          <section className="store-quote-items">
            <header><h2>Selected products</h2><span>{items.length} product types · {totalUnits} units</span></header>
            {items.map((item) => (
              <article className="store-quote-item" key={item.id}>
                <div className="store-quote-item-info">
                  <strong>{item.name}</strong>
                  <span>SKU: {item.sku}</span>
                  <small>Indicative unit price: {new Intl.NumberFormat("en-NP", { style: "currency", currency: item.currency, maximumFractionDigits: 2 }).format(item.unitPrice)}</small>
                </div>
                <div className="store-quote-item-actions">
                  <div className="store-quantity-control">
                    <button type="button" aria-label={`Decrease ${item.name} quantity`} disabled={item.quantity <= 1} onClick={() => setQuantity(item.id, item.quantity - 1)}><Minus size={14} /></button>
                    <input aria-label={`${item.name} quantity`} type="number" min="1" max="100000" value={item.quantity} onChange={(event) => setQuantity(item.id, Number(event.target.value))} />
                    <button type="button" aria-label={`Increase ${item.name} quantity`} disabled={item.quantity >= 100000} onClick={() => setQuantity(item.id, item.quantity + 1)}><Plus size={14} /></button>
                  </div>
                  <button type="button" className="store-quote-remove" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name}`}><Trash2 size={16} /> Remove</button>
                </div>
              </article>
            ))}
            <p className="store-quote-disclaimer">Displayed prices are indicative only. Final quotation, stock confirmation, applicable taxes and delivery charges will be confirmed by our team.</p>
          </section>

          <section className="store-quote-form-panel">
            <p className="store-eyebrow">CONTACT DETAILS</p>
            <h2>Where should we send your quotation?</h2>
            <form onSubmit={submit}>
              <label>Full name *<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
              <label>Business email *<input required type="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <label>Company / organisation<input maxLength={160} value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} /></label>
              <label>Country *<input required minLength={2} maxLength={100} value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} /></label>
              <label>Quantity details, use case or technical requirements *<textarea required minLength={20} maxLength={1200} rows={5} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder="Tell us about your project, required specifications, delivery location or target date." /></label>
              {request.isError && <p className="store-enquiry-error" role="alert">{request.error.message || "Could not submit your request. Please try again."}</p>}
              <button className="store-enquiry-button store-quote-submit" type="submit" disabled={request.isPending}>
                {request.isPending ? "Sending request…" : "Send quotation request"} <ArrowRight size={17} />
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
