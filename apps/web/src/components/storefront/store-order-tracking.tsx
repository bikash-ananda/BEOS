"use client";

import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { ArrowLeft, PackageCheck, Search } from "lucide-react";
import { apiFetch } from "@/lib/api";

interface TrackedOrder {
  orderNo: string;
  status: string;
  paymentStatus: string;
  orderDate: string;
  shippedDate: string | null;
  deliveredDate: string | null;
  totalAmount: string | number;
  taxAmount: string | number;
  shippingCost: string | number;
  items: Array<{ sku: string; productName: string | null; quantity: number; total: string | number }>;
}

export default function StoreOrderTracking({ lang }: { lang: string }) {
  const ne = lang === "ne";
  const t = (en: string, np: string) => (ne ? np : en);
  const [orderNo, setOrderNo] = useState("");
  const [email, setEmail] = useState("");
  const lookup = useMutation({
    mutationFn: () => apiFetch<TrackedOrder>(
      `/public/orders/${encodeURIComponent(orderNo.trim())}?email=${encodeURIComponent(email.trim())}`,
    ),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    lookup.mutate();
  }
  const order = lookup.data;
  return (
    <main className="store-page store-checkout-page">
      <Link className="store-back-link" href={`/${lang}/store`}><ArrowLeft size={16} /> {t("Back to store", "स्टोरमा फर्कनुहोस्")}</Link>
      <header className="store-quote-heading">
        <p className="store-eyebrow">{t("ORDER STATUS", "अर्डरको अवस्था")}</p>
        <h1>{t("Track your order", "आफ्नो अर्डर ट्र्याक गर्नुहोस्")}</h1>
        <p>{t("Enter your order number and the email used at checkout.", "अर्डर नम्बर र चेकआउटमा प्रयोग गरिएको इमेल राख्नुहोस्।")}</p>
      </header>
      <section className="store-quote-form-panel" style={{ maxWidth: 620, margin: "0 auto" }}>
        <form onSubmit={submit}>
          <label>{t("Order number *", "अर्डर नम्बर *")}<input required maxLength={80} value={orderNo} onChange={(event) => setOrderNo(event.target.value)} /></label>
          <label>{t("Checkout email *", "चेकआउट इमेल *")}<input required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          {lookup.isError && <p className="store-enquiry-error" role="alert">{t("Order not found. Check the details and try again.", "अर्डर भेटिएन। विवरण जाँचेर पुनः प्रयास गर्नुहोस्।")}</p>}
          <button className="store-enquiry-button store-quote-submit" type="submit" disabled={lookup.isPending}>
            <Search size={17} /> {lookup.isPending ? t("Checking…", "जाँच हुँदैछ…") : t("Find order", "अर्डर खोज्नुहोस्")}
          </button>
        </form>
      </section>
      {order && (
        <section className="scope-register customer-register" style={{ maxWidth: 900, margin: "24px auto" }}>
          <header className="customer-register-header">
            <div><p className="store-eyebrow">{t("ORDER FOUND", "अर्डर भेटियो")}</p><h2><PackageCheck size={20} /> {order.orderNo}</h2></div>
            <strong>{order.status}</strong>
          </header>
          <p>{t("Payment status", "भुक्तानी अवस्था")}: {order.paymentStatus}</p>
          <p>{t("Placed", "अर्डर मिति")}: {new Date(order.orderDate).toLocaleString()}</p>
          {order.shippedDate && <p>{t("Shipped", "पठाइएको")}: {new Date(order.shippedDate).toLocaleString()}</p>}
          {order.deliveredDate && <p>{t("Delivered", "डेलिभर भएको")}: {new Date(order.deliveredDate).toLocaleString()}</p>}
          <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>{t("Product", "उत्पादन")}</th><th>{t("Quantity", "परिमाण")}</th><th>{t("Line total", "जम्मा")}</th></tr></thead><tbody>{order.items.map((item) => <tr key={item.sku}><td><strong>{item.productName || item.sku}</strong><small>{item.sku}</small></td><td>{item.quantity}</td><td>NPR {Number(item.total).toLocaleString("en-NP", { minimumFractionDigits: 2 })}</td></tr>)}</tbody></table></div>
          <p><strong>{t("Total", "कुल")}: NPR {Number(order.totalAmount).toLocaleString("en-NP", { minimumFractionDigits: 2 })}</strong></p>
        </section>
      )}
    </main>
  );
}
