"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Trash2 } from "lucide-react";
import { useDeferredValue, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, EmptyState, PermissionState, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";

type Currency = "NPR" | "USD" | "EUR" | "INR";
type Status = "DRAFT" | "PENDING_APPROVAL" | "APPROVED" | "SENT" | "ACCEPTED" | "REJECTED" | "EXPIRED";
interface Customer { id: string; name: string; email: string; status: string }
interface Product { id: string; sku: string; name: string; unitPrice: string | number; currency: Currency; isActive: boolean }
interface Enquiry { id: string; name: string; email: string; company: string | null; need: string; status: string }
interface Line { productId: string; quantity: number; discountPercent: number; taxPercent: number }
interface Quotation {
  id: string; quoteNo: string; status: Status; currency: Currency; validUntil: string | null;
  subtotal: string | number; discountTotal: string | number; taxTotal: string | number; total: string | number;
  createdAt: string; customer: { id: string; name: string; email: string };
  items: Array<{ id: string; sku: string | null; description: string; quantity: number; unitPrice: string | number; discountPercent: string | number; taxPercent: string | number; lineTotal: string | number }>;
}
interface Page<T> { items: T[]; total: number; page: number; limit: number }
const statusLabels: Record<Status, string> = {
  DRAFT: "Draft", PENDING_APPROVAL: "Pending approval", APPROVED: "Approved",
  SENT: "Sent", ACCEPTED: "Accepted", REJECTED: "Rejected", EXPIRED: "Expired",
};
const currencyFormat = (value: number | string, currency: Currency) =>
  new Intl.NumberFormat("en-NP", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
const blankLine: Line = { productId: "", quantity: 1, discountPercent: 0, taxPercent: 0 };

export default function QuotationsWorkspace() {
  const user = useSession();
  const client = useQueryClient();
  const canRead = user.permissions.includes("quotations.read");
  const canWrite = user.permissions.includes("quotations.write");
  const canApprove = user.permissions.includes("quotations.approve");
  const canManage = user.permissions.includes("quotations.manage");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [enquiryId, setEnquiryId] = useState("");
  const [currency, setCurrency] = useState<Currency>("NPR");
  const [validUntil, setValidUntil] = useState("");
  const [terms, setTerms] = useState("Prices are valid until the date stated above. Delivery and payment terms are subject to final confirmation.");
  const [lines, setLines] = useState<Line[]>([{ ...blankLine }]);

  const quotations = useQuery({
    queryKey: ["quotations", deferredSearch],
    enabled: canRead,
    queryFn: () => apiFetch<Page<Quotation>>(`/quotations?page=1&limit=50${deferredSearch.trim() ? `&search=${encodeURIComponent(deferredSearch.trim())}` : ""}`),
  });
  const customers = useQuery({
    queryKey: ["quotation-customers"],
    enabled: canWrite && showForm,
    queryFn: () => apiFetch<Page<Customer>>("/customers?page=1&limit=100"),
  });
  const enquiries = useQuery({
    queryKey: ["quotation-enquiries"],
    enabled: canWrite && showForm,
    queryFn: () => apiFetch<Page<Enquiry>>("/enquiries?page=1&limit=100"),
  });
  const products = useQuery({
    queryKey: ["quotation-products"],
    enabled: canWrite && showForm,
    queryFn: () => apiFetch<Page<Product>>("/products?page=1&limit=100"),
  });

  const availableProducts = useMemo(
    () => (products.data?.items ?? []).filter((product) => product.isActive && product.currency === currency),
    [products.data, currency],
  );
  const create = useMutation({
    mutationFn: () => {
      if (!customerId) throw new Error("Choose a customer");
      if (!lines.length || lines.some((line) => !line.productId)) throw new Error("Choose a product for every quotation line");
      return apiFetch<Quotation>("/quotations", {
        method: "POST",
        ...jsonBody({
          customerId, enquiryId: enquiryId || undefined, currency, validUntil: validUntil || undefined, terms: terms.trim() || undefined,
          items: lines.map((line) => ({
            productId: line.productId,
            description: products.data?.items.find((product) => product.id === line.productId)?.name ?? "Product",
            quantity: line.quantity,
            discountPercent: line.discountPercent,
            taxPercent: line.taxPercent,
          })),
        }),
      });
    },
    onSuccess: async (quotation) => {
      toast.success(`Draft ${quotation.quoteNo} created`);
      setShowForm(false); setCustomerId(""); setEnquiryId(""); setLines([{ ...blankLine }]); setValidUntil("");
      await client.invalidateQueries({ queryKey: ["quotations"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const action = useMutation({
    mutationFn: ({ id, name }: { id: string; name: "submit" | "approve" | "reject" | "mark-sent" | "accept" | "decline" }) =>
      apiFetch<Quotation>(`/quotations/${id}/${name}`, { method: "POST" }),
    onSuccess: async (quotation) => {
      toast.success(`${quotation.quoteNo}: ${statusLabels[quotation.status]}`);
      await client.invalidateQueries({ queryKey: ["quotations"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function addLine() { setLines((current) => [...current, { ...blankLine }]); }
  function updateLine(index: number, value: Partial<Line>) {
    setLines((current) => current.map((line, i) => i === index ? { ...line, ...value } : line));
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); create.mutate(); }

  if (!canRead) return <main className="workspace-page"><PermissionState>Your role does not include access to quotations.</PermissionState></main>;

  return (
    <main className="workspace-page customers-page quotation-page">
      <section className="page-heading">
        <div><p className="rail-label">MITRA / Sales</p><h1>Quotations</h1><p>Prepare, review and track customer quotations with controlled approvals.</p></div>
        {canWrite && <Button onClick={() => setShowForm(true)}><Plus /> New quotation</Button>}
      </section>
      <section className="scope-register customer-register" aria-labelledby="quotation-register-heading">
        <header className="customer-register-header">
          <div><h2 id="quotation-register-heading">Quotation register</h2><p>{quotations.data?.total ?? 0} quotation records</p></div>
          <label className="customer-search"><Search aria-hidden="true" /><span className="sr-only">Search quotations</span><input type="search" value={search} placeholder="Search quote number or customer" onChange={(event) => setSearch(event.target.value)} /></label>
        </header>
        <QueryGate queries={[quotations]} label="Quotations">
          {quotations.data?.items.length ? (
            <div className="customer-table-wrap">
              <table className="customer-table">
                <thead><tr><th>Quotation</th><th>Customer</th><th>Date / Validity</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{quotations.data.items.map((quote) => (
                  <tr key={quote.id}>
                    <td><strong>{quote.quoteNo}</strong><small>{quote.items.length} line items</small></td>
                    <td><strong>{quote.customer.name}</strong><small>{quote.customer.email}</small></td>
                    <td>{new Date(quote.createdAt).toLocaleDateString()}<small>{quote.validUntil ? `Valid to ${new Date(quote.validUntil).toLocaleDateString()}` : "No expiry set"}</small></td>
                    <td><strong>{currencyFormat(quote.total, quote.currency)}</strong><small>Tax {currencyFormat(quote.taxTotal, quote.currency)}</small></td>
                    <td><span className={`customer-status customer-status-${quote.status === "ACCEPTED" ? "active" : quote.status === "REJECTED" || quote.status === "EXPIRED" ? "inactive" : "pending"}`}>{statusLabels[quote.status]}</span></td>
                    <td className="customer-actions">
                      {quote.status === "DRAFT" && canWrite && <Button type="button" variant="quiet" disabled={action.isPending} onClick={() => action.mutate({ id: quote.id, name: "submit" })}>Submit</Button>}
                      {quote.status === "PENDING_APPROVAL" && canApprove && <><Button type="button" variant="quiet" disabled={action.isPending} onClick={() => action.mutate({ id: quote.id, name: "approve" })}>Approve</Button><Button type="button" variant="quiet" disabled={action.isPending} onClick={() => action.mutate({ id: quote.id, name: "reject" })}>Reject</Button></>}
                      {quote.status === "APPROVED" && canWrite && <Button type="button" variant="quiet" disabled={action.isPending} onClick={() => action.mutate({ id: quote.id, name: "mark-sent" })}>Mark sent</Button>}
                      {quote.status === "SENT" && canManage && <><Button type="button" variant="quiet" disabled={action.isPending} onClick={() => action.mutate({ id: quote.id, name: "accept" })}>Accepted</Button><Button type="button" variant="quiet" disabled={action.isPending} onClick={() => action.mutate({ id: quote.id, name: "decline" })}>Declined</Button></>}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <EmptyState title="No quotations yet">{search ? "Try another search." : canWrite ? "Create the first formal quotation for a customer." : "Quotations will appear here when available."}</EmptyState>}
        </QueryGate>
      </section>

      {canWrite && showForm && (
        <div className="customer-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}>
          <section className="customer-modal quotation-modal" role="dialog" aria-modal="true" aria-labelledby="quotation-form-title">
            <header><div><span className="customer-modal-icon"><Plus /></span><div><h2 id="quotation-form-title">Create quotation</h2><p>Prices for catalogue products are read from the server.</p></div></div><button type="button" className="customer-modal-close" aria-label="Close" onClick={() => setShowForm(false)}>×</button></header>
            <QueryGate queries={[customers, products, enquiries]} label="Customer, enquiry and product data">
              <form onSubmit={submit}>
                <div className="customer-form-grid">
                  <label>Enquiry (optional)<select value={enquiryId} onChange={(event) => { const selected = event.target.value; setEnquiryId(selected); const enquiry = enquiries.data?.items.find((item) => item.id === selected); const match = enquiry && customers.data?.items.find((customer) => customer.email.toLowerCase() === enquiry.email.toLowerCase()); if (match) setCustomerId(match.id); }}><option value="">No linked enquiry</option>{(enquiries.data?.items ?? []).filter((item) => item.status !== "SPAM").map((item) => <option key={item.id} value={item.id}>{item.name} · {item.need} · {item.email}</option>)}</select></label>
                  <label>Customer *<select required value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">Select customer</option>{(customers.data?.items ?? []).filter((customer) => customer.status === "Active").map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.email}</option>)}</select></label>
                  <label>Currency<select value={currency} onChange={(event) => { setCurrency(event.target.value as Currency); setLines((current) => current.map((line) => ({ ...line, productId: "" }))); }}><option>NPR</option><option>USD</option><option>INR</option><option>EUR</option></select></label>
                  <label>Valid until<input type="date" value={validUntil} onChange={(event) => setValidUntil(event.target.value)} /></label>
                  <label className="customer-address">Terms<textarea rows={3} maxLength={5000} value={terms} onChange={(event) => setTerms(event.target.value)} /></label>
                </div>
                <div className="quotation-lines">
                  <div className="quotation-lines-heading"><h3>Quotation items</h3><Button type="button" variant="secondary" onClick={addLine}><Plus /> Add line</Button></div>
                  {lines.map((line, index) => {
                    const product = availableProducts.find((item) => item.id === line.productId);
                    return <div className="quotation-line" key={index}>
                      <label>Product<select required value={line.productId} onChange={(event) => updateLine(index, { productId: event.target.value })}><option value="">Select product</option>{availableProducts.map((item) => <option key={item.id} value={item.id}>{item.sku} · {item.name} ({currencyFormat(item.unitPrice, currency)})</option>)}</select></label>
                      <label>Qty<input type="number" min="1" max="1000000" step="1" value={line.quantity} onChange={(event) => updateLine(index, { quantity: Math.max(1, Number(event.target.value)) })} /></label>
                      <label>Discount %<input type="number" min="0" max="100" step="0.01" value={line.discountPercent} onChange={(event) => updateLine(index, { discountPercent: Math.min(100, Math.max(0, Number(event.target.value))) })} /></label>
                      <label>Tax %<input type="number" min="0" max="100" step="0.01" value={line.taxPercent} onChange={(event) => updateLine(index, { taxPercent: Math.min(100, Math.max(0, Number(event.target.value))) })} /></label>
                      <div className="quotation-line-total">{product ? currencyFormat(Number(product.unitPrice) * line.quantity * (1 - line.discountPercent / 100) * (1 + line.taxPercent / 100), currency) : "—"}</div>
                      <button type="button" className="quotation-remove-line" aria-label="Remove line" disabled={lines.length === 1} onClick={() => setLines((current) => current.filter((_, i) => i !== index))}><Trash2 size={16} /></button>
                    </div>;
                  })}
                  {products.data && availableProducts.length === 0 && <p className="quotation-help">No active products are available in {currency}. Add products in the catalogue or choose another currency.</p>}
                </div>
                <footer><Button type="button" variant="secondary" onClick={() => setShowForm(false)}>Cancel</Button><Button type="submit" disabled={create.isPending || !availableProducts.length}>{create.isPending ? "Creating…" : "Save draft quotation"}</Button></footer>
              </form>
            </QueryGate>
          </section>
        </div>
      )}
    </main>
  );
}
