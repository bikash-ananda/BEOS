"use client";

import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { apiFetch, jsonBody } from "@/lib/api";
import { useQuoteCart } from "./store-cart";

interface CheckoutForm {
  name: string;
  email: string;
  phone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingProvince: string;
  shippingPostalCode: string;
  customerNotes: string;
  paymentMethod: "COD" | "BANK_TRANSFER" | "ESEWA" | "KHALTI" | "FONEPAY";
}

interface CheckoutResult {
  orderNo: string;
  status: string;
  paymentStatus: string;
  currency: string;
  subtotal: string;
  tax: string;
  shipping: string;
  total: string;
  paymentMethod: string;
}

const initialForm: CheckoutForm = {
  name: "",
  email: "",
  phone: "",
  shippingAddress: "",
  shippingCity: "",
  shippingProvince: "",
  shippingPostalCode: "",
  customerNotes: "",
  paymentMethod: "COD",
};

export default function StoreCheckout({ lang }: { lang: string }) {
  const ne = lang === "ne";
  const t = (en: string, np: string) => (ne ? np : en);
  const {
    checkoutItems,
    setCheckoutQuantity,
    removeCheckoutItem,
    clearCheckout,
  } = useQuoteCart();
  const [form, setForm] = useState<CheckoutForm>(initialForm);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const total = checkoutItems.reduce(
    (sum, item) => sum + (item.unitPrice ?? 0) * item.quantity,
    0,
  );
  const currency = checkoutItems[0]?.currency ?? "NPR";

  const checkout = useMutation({
    mutationFn: (value: CheckoutForm) =>
      apiFetch<CheckoutResult>("/public/orders", {
        method: "POST",
        ...jsonBody({
          ...value,
          idempotencyKey: window.crypto.randomUUID(),
          items: checkoutItems.map((item) => ({
            productId: item.id,
            quantity: item.quantity,
          })),
        }),
      }),
    onSuccess: (order) => {
      setResult(order);
      clearCheckout();
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (checkoutItems.length) checkout.mutate(form);
  }

  if (result) {
    return (
      <main className="store-page store-checkout-page">
        <section className="store-state store-checkout-success" role="status">
          <ShoppingCart size={38} />
          <p className="store-eyebrow">{t("ORDER RECEIVED", "अर्डर प्राप्त भयो")}</p>
          <h1>{t("Thank you for your order", "तपाईंको अर्डरका लागि धन्यवाद")}</h1>
          <p>{t("Your order has been recorded. Our team will confirm stock and delivery details.", "तपाईंको अर्डर दर्ता भएको छ। हाम्रो टोलीले मौज्दात र डेलिभरी विवरण पुष्टि गर्नेछ।")}</p>
          <strong className="store-order-number">{result.orderNo}</strong>
          <p>{t("Order total", "अर्डर जम्मा")}: {new Intl.NumberFormat("en-NP", { style: "currency", currency: result.currency }).format(Number(result.total))}</p>
          <p>{t("Payment", "भुक्तानी")}: {result.paymentMethod} · {result.paymentStatus}</p>
          <Link className="store-enquiry-button" href={`/${lang}/store/track`}>{t("Track this order", "यो अर्डर ट्र्याक गर्नुहोस्")} <ArrowRight size={17} /></Link>
          <Link className="store-enquiry-button" href={`/${lang}/store`}>{t("Continue shopping", "किनमेल जारी राख्नुहोस्")} <ArrowRight size={17} /></Link>
        </section>
      </main>
    );
  }

  return (
    <main className="store-page store-checkout-page">
      <Link className="store-back-link" href={`/${lang}/store`}>
        <ArrowLeft size={16} /> {t("Continue shopping", "किनमेल जारी राख्नुहोस्")}
      </Link>
      <header className="store-quote-heading">
        <p className="store-eyebrow">{t("SECURE ORDER REQUEST", "सुरक्षित अर्डर अनुरोध")}</p>
        <h1>{t("Checkout", "चेकआउट")}</h1>
        <p>{t("Your order is confirmed after stock review by our team. Prices are calculated again by the server at checkout.", "हाम्रो टोलीले मौज्दात जाँच गरेपछि अर्डर पुष्टि हुनेछ। चेकआउटमा मूल्य सर्भरबाट पुनः गणना गरिन्छ।")}</p>
      </header>

      {checkoutItems.length === 0 ? (
        <section className="store-state">
          <ShoppingCart size={36} />
          <h2>{t("Your cart is empty", "तपाईंको कार्ट खाली छ")}</h2>
          <Link className="store-enquiry-button" href={`/${lang}/store`}>{t("Browse products", "उत्पादन हेर्नुहोस्")} <ArrowRight size={17} /></Link>
        </section>
      ) : (
        <div className="store-quote-layout">
          <section className="store-quote-items">
            <header>
              <h2>{t("Your items", "तपाईंका उत्पादनहरू")}</h2>
              <span>{checkoutItems.reduce((sum, item) => sum + item.quantity, 0)} {t("units", "थान")}</span>
            </header>
            {checkoutItems.map((item) => (
              <article className="store-quote-item" key={item.id}>
                <div className="store-quote-item-info">
                  <strong>{item.name}</strong>
                  <span>SKU: {item.sku}</span>
                  <small>
                    {item.unitPrice == null
                      ? "Price unavailable"
                      : new Intl.NumberFormat("en-NP", {
                          style: "currency",
                          currency: item.currency,
                        }).format(item.unitPrice)}{" "}
                    × {item.quantity}
                  </small>
                </div>
                <div className="store-quote-item-actions">
                  <div className="store-quantity-control">
                    <button type="button" aria-label={t("Decrease quantity", "परिमाण घटाउनुहोस्")} disabled={item.quantity <= 1} onClick={() => setCheckoutQuantity(item.id, item.quantity - 1)}><Minus size={14} /></button>
                    <input aria-label={t("Quantity", "परिमाण")} type="number" min="1" max="100000" value={item.quantity} onChange={(event) => setCheckoutQuantity(item.id, Number(event.target.value))} />
                    <button type="button" aria-label={t("Increase quantity", "परिमाण बढाउनुहोस्")} onClick={() => setCheckoutQuantity(item.id, item.quantity + 1)}><Plus size={14} /></button>
                  </div>
                  <button type="button" className="store-quote-remove" onClick={() => removeCheckoutItem(item.id)}><Trash2 size={15} /> {t("Remove", "हटाउनुहोस्")}</button>
                </div>
              </article>
            ))}
            <div className="store-checkout-total">
              <span>{t("Estimated subtotal", "अनुमानित जम्मा")}</span>
              <strong>{new Intl.NumberFormat("en-NP", { style: "currency", currency }).format(total)}</strong>
              <small>{t("Taxes and delivery charges are not included and will be confirmed before dispatch.", "कर र ढुवानी शुल्क समावेश छैन; पठाउनुअघि पुष्टि गरिनेछ।")}</small>
            </div>
          </section>

          <section className="store-quote-form-panel">
            <p className="store-eyebrow">{t("DELIVERY & PAYMENT", "डेलिभरी तथा भुक्तानी")}</p>
            <h2>{t("Where should we deliver?", "कहाँ डेलिभरी गर्ने?")}</h2>
            <form onSubmit={submit}>
              <label>{t("Full name *", "पूरा नाम *")}<input required minLength={2} maxLength={120} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
              <label>{t("Email *", "इमेल *")}<input required type="email" maxLength={254} autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
              <label>{t("Phone number", "फोन नम्बर")}<input type="tel" maxLength={32} autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
              <label>{t("Delivery address *", "डेलिभरी ठेगाना *")}<textarea required minLength={5} maxLength={500} autoComplete="street-address" rows={3} value={form.shippingAddress} onChange={(e) => setForm({ ...form, shippingAddress: e.target.value })} /></label>
              <label>{t("City / Municipality *", "शहर / नगरपालिका *")}<input required maxLength={120} autoComplete="address-level2" value={form.shippingCity} onChange={(e) => setForm({ ...form, shippingCity: e.target.value })} /></label>
              <label>{t("Province", "प्रदेश")}<input maxLength={120} autoComplete="address-level1" value={form.shippingProvince} onChange={(e) => setForm({ ...form, shippingProvince: e.target.value })} /></label>
              <label>{t("Postal code", "हुलाक कोड")}<input maxLength={20} autoComplete="postal-code" value={form.shippingPostalCode} onChange={(e) => setForm({ ...form, shippingPostalCode: e.target.value })} /></label>
              <label>{t("Payment method *", "भुक्तानी विधि *")}
                <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as CheckoutForm["paymentMethod"] })}>
                  <option value="COD">{t("Cash on delivery", "सामान प्राप्त गर्दा भुक्तानी")}</option>
                  <option value="BANK_TRANSFER">{t("Bank transfer (manual confirmation)", "बैंक ट्रान्सफर (म्यानुअल पुष्टि)")}</option>
                  <option value="ESEWA" disabled>eSewa {t("(activation pending)", "(सक्रिय गर्न बाँकी)")}</option>
                  <option value="KHALTI" disabled>Khalti {t("(activation pending)", "(सक्रिय गर्न बाँकी)")}</option>
                  <option value="FONEPAY" disabled>Fonepay {t("(activation pending)", "(सक्रिय गर्न बाँकी)")}</option>
                </select>
              </label>
              <label>{t("Order notes", "अर्डर सम्बन्धी नोट")}<textarea maxLength={2000} rows={3} value={form.customerNotes} onChange={(e) => setForm({ ...form, customerNotes: e.target.value })} /></label>
              {checkout.isError && <p className="store-enquiry-error" role="alert">{checkout.error.message || t("Checkout failed. Please try again.", "अर्डर गर्न सकिएन। पुनः प्रयास गर्नुहोस्।")}</p>}
              <button className="store-enquiry-button store-quote-submit" type="submit" disabled={checkout.isPending}>
                {checkout.isPending ? t("Submitting order…", "अर्डर पठाउँदै…") : t("Place order", "अर्डर गर्नुहोस्")} <ArrowRight size={17} />
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
