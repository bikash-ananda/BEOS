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
  const t = (en: string, ne: string) => (lang === "ne" ? ne : en);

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
        throw new Error(t("Please shorten your requirements or reduce the number of basket items.", "कृपया आफ्नो आवश्यकता छोट्याउनुहोस् वा सूचीका उत्पादन संख्या घटाउनुहोस्।"));
      }
      return apiFetch<{ received: boolean }>("/public/enquiries", {
        method: "POST",
        ...jsonBody({
          name: value.name.trim(),
          email: value.email.trim(),
          company: value.company.trim() || undefined,
          country: value.country.trim(),
          need: t(`Quotation for ${items.length} product types`, `${items.length} उत्पादन वर्गका लागि मूल्य प्रस्ताव`),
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
      <Link className="store-back-link" href={`/${lang}/store`}><ArrowLeft size={16} /> {t("Continue browsing", "उत्पादन हेर्न फर्कनुहोस्")}</Link>
      <header className="store-quote-heading">
        <p className="store-eyebrow">{t("B2B & B2C SALES", "थोक तथा खुद्रा बिक्री")}</p>
        <h1>{t("Request a quotation", "मूल्य प्रस्ताव माग्नुहोस्")}</h1>
        <p>{t("Choose products and quantities. Our sales team will review your request and confirm availability and pricing.", "उत्पादन र परिमाण छान्नुहोस्। हाम्रो बिक्री टोलीले उपलब्धता र मूल्य जाँच गरी जानकारी दिनेछ।")}</p>
      </header>

      {submitted ? (
        <section className="store-state store-quote-success" role="status">
          <Send size={32} />
          <h2>{t("Quotation request received", "मूल्य प्रस्ताव अनुरोध प्राप्त भयो")}</h2>
          <p>{t("Your request has been sent to MITRA Electronics. Our team will contact you using the details provided.", "तपाईंको अनुरोध मित्रा इलेक्ट्रोनिक्समा पठाइएको छ। दिइएको सम्पर्क विवरणमार्फत हाम्रो टोलीले सम्पर्क गर्नेछ।")}</p>
          <Link className="store-enquiry-button" href={`/${lang}/store`}>{t("Continue shopping", "किनमेल जारी राख्नुहोस्")} <ArrowRight size={17} /></Link>
        </section>
      ) : items.length === 0 ? (
        <section className="store-state store-quote-empty">
          <ShoppingBasket size={36} />
          <h2>{t("Your quotation basket is empty", "तपाईंको कोटेसन सूची खाली छ")}</h2>
          <p>{t("Add products from our catalogue to request pricing in one go.", "एकैपटक मूल्य माग्न क्याटलगबाट उत्पादनहरू थप्नुहोस्।")}</p>
          <Link className="store-enquiry-button" href={`/${lang}/store`}>{t("Browse products", "उत्पादनहरू हेर्नुहोस्")} <ArrowRight size={17} /></Link>
        </section>
      ) : (
        <div className="store-quote-layout">
          <section className="store-quote-items">
            <header><h2>{t("Selected products", "छानिएका उत्पादनहरू")}</h2><span>{t(`${items.length} product types · ${totalUnits} units`, `${items.length} उत्पादन वर्ग · ${totalUnits} थान`)}</span></header>
            {items.map((item) => (
              <article className="store-quote-item" key={item.id}>
                <div className="store-quote-item-info">
                  <strong>{item.name}</strong>
                  <span>SKU: {item.sku}</span>
                  <small>
                    {item.unitPrice == null
                      ? t("Price to be confirmed", "मूल्य पुष्टि हुन बाँकी")
                      : `${t("Indicative unit price:", "अनुमानित प्रति थान मूल्य:")} ${new Intl.NumberFormat(
                          "en-NP",
                          {
                            style: "currency",
                            currency: item.currency,
                            maximumFractionDigits: 2,
                          },
                        ).format(item.unitPrice)}`}
                  </small>
                </div>
                <div className="store-quote-item-actions">
                  <div className="store-quantity-control">
                    <button type="button" aria-label={t(`Decrease ${item.name} quantity`, `${item.name} को परिमाण घटाउनुहोस्`)} disabled={item.quantity <= 1} onClick={() => setQuantity(item.id, item.quantity - 1)}><Minus size={14} /></button>
                    <input aria-label={t(`${item.name} quantity`, `${item.name} को परिमाण`)} type="number" min="1" max="100000" value={item.quantity} onChange={(event) => setQuantity(item.id, Number(event.target.value))} />
                    <button type="button" aria-label={t(`Increase ${item.name} quantity`, `${item.name} को परिमाण बढाउनुहोस्`)} disabled={item.quantity >= 100000} onClick={() => setQuantity(item.id, item.quantity + 1)}><Plus size={14} /></button>
                  </div>
                  <button type="button" className="store-quote-remove" onClick={() => removeItem(item.id)} aria-label={t(`Remove ${item.name}`, `${item.name} हटाउनुहोस्`)}><Trash2 size={16} /> {t("Remove", "हटाउनुहोस्")}</button>
                </div>
              </article>
            ))}
            <p className="store-quote-disclaimer">{t("Displayed prices are indicative only. Final quotation, stock confirmation, applicable taxes and delivery charges will be confirmed by our team.", "देखाइएको मूल्य अनुमानित मात्र हो। अन्तिम मूल्य प्रस्ताव, मौज्दात, लागू कर र ढुवानी शुल्क हाम्रो टोलीले पुष्टि गर्नेछ।")}</p>
          </section>

          <section className="store-quote-form-panel">
            <p className="store-eyebrow">{t("CONTACT DETAILS", "सम्पर्क विवरण")}</p>
            <h2>{t("Where should we send your quotation?", "मूल्य प्रस्ताव कहाँ पठाउने?")}</h2>
            <form onSubmit={submit}>
              <label>{t("Full name *", "पूरा नाम *")}<input required minLength={2} maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
              <label>{t("Business email *", "व्यावसायिक इमेल *")}<input required type="email" maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
              <label>{t("Company / organisation", "कम्पनी / संस्था")}<input maxLength={160} value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} /></label>
              <label>{t("Country *", "देश *")}<input required minLength={2} maxLength={100} value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} /></label>
              <label>{t("Quantity details, use case or technical requirements *", "परिमाण, प्रयोग वा प्राविधिक आवश्यकता *")}<textarea required minLength={20} maxLength={1200} rows={5} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} placeholder={t("Tell us about your project, required specifications, delivery location or target date.", "आफ्नो परियोजना, आवश्यक विशिष्टता, डेलिभरी स्थान वा लक्षित मिति बताउनुहोस्।")} /></label>
              {request.isError && <p className="store-enquiry-error" role="alert">{request.error.message || t("Could not submit your request. Please try again.", "अनुरोध पठाउन सकिएन। पुनः प्रयास गर्नुहोस्।")}</p>}
              <button className="store-enquiry-button store-quote-submit" type="submit" disabled={request.isPending}>
                {request.isPending ? t("Sending request…", "पठाउँदै…") : t("Send quotation request", "मूल्य प्रस्ताव अनुरोध पठाउनुहोस्")} <ArrowRight size={17} />
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
