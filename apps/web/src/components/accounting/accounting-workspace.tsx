"use client";

import { ArrowDownToLine, BookOpenCheck, Building2, FilePlus2, ReceiptText, WalletCards } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, EmptyState } from "@/components/ui";
import { apiFetch, jsonBody, type ApiPath } from "@/lib/api";

type Tab = "overview" | "accounts" | "journals" | "invoices" | "expenses" | "payments";
type Branch = { id: string; name: string; code: string };
type Account = { id: string; code: string; name: string; description: string | null; type: string; balance: number | string; branchId: string; branch: { id: string; name: string }; _count: { entries: number } };
type Invoice = { id: string; invoiceNo: string; amount: number | string; amountPaid: number | string; status: string; issueDate: string; dueDate: string; description: string | null; account: { id: string; code: string; name: string }; branch: { name: string } };
type Expense = { id: string; expenseNo: string; description: string; amount: number | string; category: string; status: string; claimedByName: string; createdAt: string; branch: { name: string } };
type Payment = { id: string; amount: number | string; paymentDate: string; paymentMethod: string; referenceNo: string | null; invoice: { invoiceNo: string; branch: { name: string } } };
type Journal = { reference: string; entryDate: string; description: string; debit: number; credit: number; lines: Array<{ account: { id: string; code: string; name: string; type: string }; debit: number; credit: number }> };
type Overview = { invoices: { total: number; invoiced: number; received: number; receivable: number; overdue: number }; expenses: { total: number; totalAmount: number; pending: number }; accounts: { total: number; assets: number; liabilities: number } };

const tabs: Array<{ id: Tab; label: string; icon: typeof BookOpenCheck }> = [
  { id: "overview", label: "Overview", icon: BookOpenCheck },
  { id: "accounts", label: "Chart of accounts", icon: Building2 },
  { id: "journals", label: "Journal entries", icon: BookOpenCheck },
  { id: "invoices", label: "Invoices", icon: FilePlus2 },
  { id: "expenses", label: "Expenses", icon: ReceiptText },
  { id: "payments", label: "Payments", icon: WalletCards },
];

export function AccountingWorkspace() {
  const user = useSession();
  const client = useQueryClient();
  const canWrite = user.permissions.includes("accounting.write");
  const canApprove = user.permissions.includes("accounting.approve");
  const [tab, setTab] = useState<Tab>("overview");
  const [branchId, setBranchId] = useState(user.branch?.id ?? "");
  const [form, setForm] = useState<"account" | "journal" | "invoice" | "expense" | "payment" | null>(null);
  const [paymentInvoiceId, setPaymentInvoiceId] = useState("");
  const [ledgerId, setLedgerId] = useState("");
  const branches = useQuery({ queryKey: ["accounting", "branches"], queryFn: () => apiFetch<Branch[]>("/accounting/branches") });
  useEffect(() => {
    if (!branchId && branches.data?.[0]) setBranchId(branches.data[0].id);
  }, [branchId, branches.data]);
  const querySuffix = branchId ? `?branchId=${encodeURIComponent(branchId)}` : "";
  const overview = useQuery({ queryKey: ["accounting", "overview", branchId], enabled: Boolean(branchId), queryFn: () => apiFetch<Overview>(`/accounting/overview${querySuffix}`) });
  const accounts = useQuery({ queryKey: ["accounting", "accounts", branchId], enabled: Boolean(branchId) && (tab === "accounts" || form === "invoice" || form === "journal"), queryFn: () => apiFetch<Account[]>(`/accounting/accounts${querySuffix}`) });
  const journals = useQuery({ queryKey: ["accounting", "journals", branchId], enabled: Boolean(branchId) && tab === "journals", queryFn: () => apiFetch<Journal[]>(`/accounting/journal-entries${querySuffix}`) });
  const invoices = useQuery({ queryKey: ["accounting", "invoices", branchId], enabled: Boolean(branchId) && (tab === "invoices" || form === "payment"), queryFn: () => apiFetch<Invoice[]>(`/accounting/invoices${querySuffix}`) });
  const expenses = useQuery({ queryKey: ["accounting", "expenses", branchId], enabled: Boolean(branchId) && tab === "expenses", queryFn: () => apiFetch<Expense[]>(`/accounting/expenses${querySuffix}`) });
  const payments = useQuery({ queryKey: ["accounting", "payments", branchId], enabled: Boolean(branchId) && tab === "payments", queryFn: () => apiFetch<Payment[]>(`/accounting/payments${querySuffix}`) });
  const ledger = useQuery({ queryKey: ["accounting", "ledger", ledgerId], enabled: Boolean(ledgerId), queryFn: () => apiFetch<{ account: Account; entries: Array<{ id: string; debit: number | string; credit: number | string; reference: string | null; note: string | null; entryDate: string; createdAt: string }> }>(`/accounting/accounts/${ledgerId}/ledger${querySuffix}`) });
  const refresh = async () => client.invalidateQueries({ queryKey: ["accounting"] });
  const createRecord = useMutation({
    mutationFn: ({ endpoint, body }: { endpoint: ApiPath; body: Record<string, unknown> }) => apiFetch(endpoint, { method: "POST", ...jsonBody(body) }),
    onSuccess: async () => { toast.success("Accounting record saved"); setForm(null); setPaymentInvoiceId(""); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const updateRecord = useMutation({
    mutationFn: ({ endpoint, body }: { endpoint: ApiPath; body: Record<string, unknown> }) => apiFetch(endpoint, { method: "PATCH", ...jsonBody(body) }),
    onSuccess: async () => { toast.success("Accounting record updated"); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branchId || !form) return;
    const data = new FormData(event.currentTarget);
    if (form === "account") createRecord.mutate({ endpoint: "/accounting/accounts", body: { branchId, code: data.get("code"), name: data.get("name"), type: data.get("type"), description: data.get("description") } });
    if (form === "invoice") createRecord.mutate({ endpoint: "/accounting/invoices", body: { branchId, invoiceNo: data.get("invoiceNo"), amount: Number(data.get("amount")), issueDate: data.get("issueDate"), dueDate: data.get("dueDate"), accountId: data.get("accountId"), description: data.get("description") } });
    if (form === "expense") createRecord.mutate({ endpoint: "/accounting/expenses", body: { branchId, expenseNo: data.get("expenseNo"), description: data.get("description"), amount: Number(data.get("amount")), category: data.get("category") } });
    if (form === "payment") createRecord.mutate({ endpoint: "/accounting/payments", body: { invoiceId: paymentInvoiceId, amount: Number(data.get("amount")), paymentDate: data.get("paymentDate"), paymentMethod: data.get("paymentMethod"), referenceNo: data.get("referenceNo"), notes: data.get("notes") } });
    if (form === "journal") {
      const accountIds = data.getAll("lineAccountId").map(String);
      const debits = data.getAll("lineDebit").map((value) => Number(value || 0));
      const credits = data.getAll("lineCredit").map((value) => Number(value || 0));
      const lines = accountIds.flatMap((accountId, index) => accountId ? [{ accountId, debit: debits[index] ?? 0, credit: credits[index] ?? 0 }] : []);
      createRecord.mutate({ endpoint: "/accounting/journal-entries", body: { branchId, entryDate: data.get("entryDate"), description: data.get("description"), lines } });
    }
  }

  return (
    <main className="workspace-page accounting-page">
      <section className="page-heading accounting-heading">
        <div><p className="rail-label">Finance / Company records</p><h1>Accounting workspace</h1><p>Keep accounts, invoices, supplier expenses, and incoming payments in one controlled ledger workspace.</p></div>
        <label className="accounting-branch"><span>Operating branch</span><select value={branchId} onChange={(event) => setBranchId(event.target.value)} disabled={!branches.data?.length}><option value="">Choose branch</option>{branches.data?.map((branch) => <option key={branch.id} value={branch.id}>{branch.name} · {branch.code}</option>)}</select></label>
      </section>
      {!branchId ? <EmptyState title="Choose an operating branch">A branch is needed to keep accounting records correctly scoped.</EmptyState> : <>
        <section className="accounting-metrics" aria-label="Accounting summary">
          <Summary label="Receivables" value={money(overview.data?.invoices.receivable)} hint={`${overview.data?.invoices.overdue ?? 0} overdue invoices`} tone="orange" />
          <Summary label="Received" value={money(overview.data?.invoices.received)} hint={`${overview.data?.invoices.total ?? 0} invoices`} />
          <Summary label="Expenses" value={money(overview.data?.expenses.totalAmount)} hint={`${overview.data?.expenses.pending ?? 0} pending review`} />
          <Summary label="Active accounts" value={String(overview.data?.accounts.total ?? "—")} hint={`${money(overview.data?.accounts.assets)} asset balance`} />
        </section>
        <nav className="accounting-tabs" aria-label="Accounting sections">{tabs.map(({ id, label, icon: Icon }) => <button type="button" key={id} className={tab === id ? "is-active" : ""} onClick={() => { setTab(id); setForm(null); }}><Icon /> {label}</button>)}</nav>
        {form && <RecordForm tab={form} accounts={accounts.data ?? []} invoices={invoices.data ?? []} selectedInvoiceId={paymentInvoiceId} pending={createRecord.isPending} onCancel={() => setForm(null)} onSubmit={submit} />}
        {tab === "overview" && <section className="accounting-overview-grid"><article className="accounting-card"><h2>Cash flow snapshot</h2><p>Amounts are taken from posted invoices and recorded payments.</p><dl><div><dt>Issued</dt><dd>{money(overview.data?.invoices.invoiced)}</dd></div><div><dt>Collected</dt><dd>{money(overview.data?.invoices.received)}</dd></div><div><dt>Still due</dt><dd>{money(overview.data?.invoices.receivable)}</dd></div><div><dt>Expenses submitted</dt><dd>{money(overview.data?.expenses.totalAmount)}</dd></div></dl></article><article className="accounting-card accounting-next-card"><span className="accounting-card-icon"><BookOpenCheck /></span><h2>Clear records. Clear decisions.</h2><p>Use the chart of accounts for financial categories, issue invoices for approved work, and record every payment against its invoice.</p><Button variant="secondary" onClick={() => setTab("accounts")}>Open chart of accounts</Button></article></section>}
        {tab === "accounts" && <RecordList title="Chart of accounts" count={accounts.data?.length} loading={accounts.isPending} onAdd={canWrite ? () => setForm("account") : undefined}>
          {accounts.data?.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Code</th><th>Account</th><th>Type</th><th>Branch</th><th>Ledger lines</th><th>Balance</th><th></th></tr></thead><tbody>{accounts.data.map((account) => <tr key={account.id}><td><strong>{account.code}</strong></td><td><strong>{account.name}</strong><small>{account.description}</small></td><td><span className="accounting-pill">{account.type}</span></td><td>{account.branch.name}</td><td>{account._count.entries}</td><td>{money(account.balance)}</td><td><Button variant="quiet" type="button" onClick={() => setLedgerId((current) => current === account.id ? "" : account.id)}><BookOpenCheck /> Ledger</Button></td></tr>)}</tbody></table></div> : <EmptyState title="No accounts in this branch">Create the chart of accounts your accountant will use to classify transactions.</EmptyState>}
          {ledger.data && <div className="accounting-ledger"><h3>{ledger.data.account.code} · {ledger.data.account.name}</h3>{ledger.data.entries.length ? ledger.data.entries.map((entry) => <div key={entry.id}><span>{formatDate(entry.entryDate)}</span><span>{entry.reference ?? entry.note ?? "Journal entry"}</span><b>{money(entry.debit)}</b><b>{money(entry.credit)}</b></div>) : <p>No ledger activity has been recorded.</p>}</div>}
        </RecordList>}
        {tab === "journals" && <RecordList title="General journal" count={journals.data?.length} loading={journals.isPending} onAdd={canWrite ? () => setForm("journal") : undefined}>
          {journals.data?.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Reference</th><th>Date</th><th>Description</th><th>Lines</th><th>Total debits</th><th>Total credits</th></tr></thead><tbody>{journals.data.map((journal) => <tr key={journal.reference}><td><strong>{journal.reference}</strong></td><td>{formatDate(journal.entryDate)}</td><td>{journal.description}</td><td>{journal.lines.length}</td><td>{money(journal.debit)}</td><td>{money(journal.credit)}</td></tr>)}</tbody></table></div> : <EmptyState title="No journal entries yet">Post a balanced journal to record adjustments and other transactions in the general ledger.</EmptyState>}
        </RecordList>}
        {tab === "invoices" && <RecordList title="Customer invoices" count={invoices.data?.length} loading={invoices.isPending} onAdd={canWrite ? () => setForm("invoice") : undefined}>
          {invoices.data?.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Invoice</th><th>Issue / due</th><th>Account</th><th>Amount</th><th>Received</th><th>Status</th><th>Actions</th></tr></thead><tbody>{invoices.data.map((invoice) => <tr key={invoice.id}><td><strong>{invoice.invoiceNo}</strong><small>{invoice.description || "No description"}</small></td><td>{formatDate(invoice.issueDate)}<small>Due {formatDate(invoice.dueDate)}</small></td><td>{invoice.account.code} · {invoice.account.name}</td><td>{money(invoice.amount)}</td><td>{money(invoice.amountPaid)}</td><td><span className={`accounting-pill accounting-${invoice.status.toLowerCase()}`}>{invoice.status}</span></td><td><div className="accounting-action-stack">{canWrite && invoice.status === "Draft" && <Button variant="secondary" type="button" onClick={() => updateRecord.mutate({ endpoint: `/accounting/invoices/${invoice.id}/status`, body: { status: "Issued" } })}>Issue</Button>}{canWrite && ["Issued", "Partial"].includes(invoice.status) && <Button variant="quiet" type="button" onClick={() => { setPaymentInvoiceId(invoice.id); setForm("payment"); }}><WalletCards /> Payment</Button>}</div></td></tr>)}</tbody></table></div> : <EmptyState title="No invoices yet">Create an invoice after choosing its account and due date.</EmptyState>}
        </RecordList>}
        {tab === "expenses" && <RecordList title="Expense register" count={expenses.data?.length} loading={expenses.isPending} onAdd={canWrite ? () => setForm("expense") : undefined}>
          {expenses.data?.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Expense</th><th>Category</th><th>Submitted by</th><th>Branch</th><th>Amount</th><th>Status</th><th>Review</th></tr></thead><tbody>{expenses.data.map((expense) => <tr key={expense.id}><td><strong>{expense.expenseNo}</strong><small>{expense.description}</small></td><td>{expense.category}</td><td>{expense.claimedByName}</td><td>{expense.branch.name}</td><td>{money(expense.amount)}</td><td><span className={`accounting-pill accounting-${expense.status.toLowerCase()}`}>{expense.status}</span></td><td>{expense.status === "Pending" && canApprove ? <div className="accounting-action-stack"><Button variant="secondary" type="button" onClick={() => updateRecord.mutate({ endpoint: `/accounting/expenses/${expense.id}/decision`, body: { status: "Approved" } })}>Approve</Button><Button variant="quiet" type="button" onClick={() => updateRecord.mutate({ endpoint: `/accounting/expenses/${expense.id}/decision`, body: { status: "Rejected" } })}>Reject</Button></div> : expense.status === "Approved" && canApprove ? <Button variant="quiet" type="button" onClick={() => updateRecord.mutate({ endpoint: `/accounting/expenses/${expense.id}/decision`, body: { status: "Paid" } })}><ArrowDownToLine /> Mark paid</Button> : "—"}</td></tr>)}</tbody></table></div> : <EmptyState title="No expenses in this branch">Record and review company expenses with a named category and supporting description.</EmptyState>}
        </RecordList>}
        {tab === "payments" && <RecordList title="Payments received" count={payments.data?.length} loading={payments.isPending}>
          {payments.data?.length ? <div className="accounting-table-wrap"><table><thead><tr><th>Date</th><th>Invoice</th><th>Method</th><th>Reference</th><th>Amount</th></tr></thead><tbody>{payments.data.map((payment) => <tr key={payment.id}><td>{formatDate(payment.paymentDate)}</td><td><strong>{payment.invoice.invoiceNo}</strong><small>{payment.invoice.branch.name}</small></td><td>{payment.paymentMethod}</td><td>{payment.referenceNo || "—"}</td><td>{money(payment.amount)}</td></tr>)}</tbody></table></div> : <EmptyState title="No payments recorded">Payments entered against issued invoices will be listed here.</EmptyState>}
        </RecordList>}
      </>}
    </main>
  );

  function Summary({ label, value, hint, tone }: { label: string; value: string; hint: string; tone?: string }) { return <article className={`accounting-summary ${tone ?? ""}`}><span>{label}</span><strong>{value}</strong><small>{hint}</small></article>; }
  function RecordList({ title, count, loading, onAdd, children }: { title: string; count?: number; loading: boolean; onAdd?: () => void; children: ReactNode }) { return <section className="accounting-record-card"><header><div><p className="rail-label">{branchId ? branches.data?.find((item) => item.id === branchId)?.code : ""} / Financial records</p><h2>{title}</h2><p>{count ?? 0} records in selected branch</p></div>{onAdd && <Button onClick={onAdd}><FilePlus2 /> Add record</Button>}</header>{loading ? <p className="accounting-empty-note">Loading accounting records…</p> : children}</section>; }
  function RecordForm({ tab: kind, accounts: accountRows, invoices: invoiceRows, selectedInvoiceId, pending, onCancel, onSubmit }: { tab: "account" | "journal" | "invoice" | "expense" | "payment"; accounts: Account[]; invoices: Invoice[]; selectedInvoiceId: string; pending: boolean; onCancel: () => void; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
    return <form className="accounting-form" onSubmit={onSubmit}><header><div><p className="rail-label">New accounting record</p><h2>{kind === "account" ? "Add account" : kind === "invoice" ? "Create invoice" : kind === "expense" ? "Submit expense" : "Record invoice payment"}</h2></div><Button type="button" variant="quiet" onClick={onCancel}>Close</Button></header>
      {kind === "account" && <div className="accounting-form-grid"><Field label="Account code"><input name="code" required maxLength={32} /></Field><Field label="Account name"><input name="name" required maxLength={160} /></Field><Field label="Type"><select name="type"><option>Asset</option><option>Liability</option><option>Equity</option><option>Revenue</option><option>Expense</option></select></Field><Field label="Description"><input name="description" maxLength={500} /></Field></div>}
      {kind === "journal" && <><div className="accounting-form-grid"><Field label="Entry date"><input name="entryDate" type="date" required defaultValue={today()} /></Field><Field label="Description"><input name="description" required minLength={3} maxLength={1200} /></Field></div><div className="accounting-table-wrap"><table><thead><tr><th>Account</th><th>Debit (NPR)</th><th>Credit (NPR)</th></tr></thead><tbody>{Array.from({ length: 6 }, (_, index) => <tr key={index}><td><select name="lineAccountId" required={index < 2} defaultValue=""><option value="">{index < 2 ? "Choose account" : "Optional line"}</option>{accountRows.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}</select></td><td><input name="lineDebit" type="number" min="0" step="0.01" defaultValue={index < 2 ? "0.00" : ""} required={index < 2} /></td><td><input name="lineCredit" type="number" min="0" step="0.01" defaultValue={index < 2 ? "0.00" : ""} required={index < 2} /></td></tr>)}</tbody></table></div><p className="accounting-empty-note">Choose at least two accounts. Each line must contain either a debit or a credit, and both totals must match.</p></>}
      {kind === "invoice" && <div className="accounting-form-grid"><Field label="Invoice number"><input name="invoiceNo" required maxLength={48} /></Field><Field label="Amount (NPR)"><input name="amount" required type="number" min="0.01" step="0.01" /></Field><Field label="Issue date"><input name="issueDate" type="date" required defaultValue={today()} /></Field><Field label="Due date"><input name="dueDate" type="date" required defaultValue={today()} /></Field><Field label="Receivable account"><select name="accountId" required defaultValue=""><option value="" disabled>Select account</option>{accountRows.map((account) => <option key={account.id} value={account.id}>{account.code} · {account.name}</option>)}</select></Field><Field label="Description"><input name="description" maxLength={1200} /></Field></div>}
      {kind === "expense" && <div className="accounting-form-grid"><Field label="Expense number"><input name="expenseNo" required maxLength={48} /></Field><Field label="Amount (NPR)"><input name="amount" type="number" min="0.01" step="0.01" required /></Field><Field label="Category"><input name="category" required maxLength={80} placeholder="Materials, transport, rent…" /></Field><Field label="Description"><input name="description" required maxLength={1200} /></Field></div>}
      {kind === "payment" && <div className="accounting-form-grid"><Field label="Invoice"><select value={selectedInvoiceId} onChange={(event) => setPaymentInvoiceId(event.target.value)} required><option value="">Select an issued invoice</option>{invoiceRows.filter((invoice) => ["Issued", "Partial"].includes(invoice.status)).map((invoice) => <option key={invoice.id} value={invoice.id}>{invoice.invoiceNo} · remaining {money(Number(invoice.amount) - Number(invoice.amountPaid))}</option>)}</select></Field><Field label="Amount (NPR)"><input name="amount" type="number" min="0.01" step="0.01" required /></Field><Field label="Payment date"><input name="paymentDate" type="date" defaultValue={today()} required /></Field><Field label="Method"><select name="paymentMethod"><option>Bank</option><option>Cash</option><option>Check</option><option>Online</option></select></Field><Field label="Reference"><input name="referenceNo" maxLength={120} /></Field><Field label="Notes"><input name="notes" maxLength={1000} /></Field></div>}
      <div className="project-inline-actions"><Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button><Button disabled={pending}>{pending ? "Saving…" : <><FilePlus2 /> Save record</>}</Button></div>
    </form>;
  }
  function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }
}

function money(value: number | string | undefined) { const amount = Number(value ?? 0); return new Intl.NumberFormat("en-NP", { style: "currency", currency: "NPR", maximumFractionDigits: 2 }).format(amount); }
function formatDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-NP", { dateStyle: "medium" }).format(date); }
function today() { const date = new Date(); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 10); }
