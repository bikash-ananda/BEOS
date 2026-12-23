"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Clock3, LoaderCircle, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { useSession } from "@/components/session-boundary";
import { apiFetch, jsonBody } from "@/lib/api";

interface Agent {
  key: string;
  name: string;
  description: string;
  purpose: string;
  requiresApproval: boolean;
  mode: string;
  executionEnabled: boolean;
}
interface AgentTask {
  id: string;
  title: string;
  status: string;
  createdAt: string;
  agent: { key: string; name: string };
}
interface AgentResult {
  taskId: string;
  agent: { key: string; name: string };
  status: string;
  answer: string;
  sources: { documentId: string; title: string; score: number }[];
  products: {
    id: string;
    sku: string;
    name: string;
    salePrice: string;
    currency: string;
    availableQuantity: number;
    stockStatus: string;
  }[];
  suppliers: {
    productId: string;
    supplier: string;
    leadTimeDays: number | null;
    minimumOrderQty: number | null;
    isPreferred: boolean;
  }[];
  businessContext: {
    projects: { code: string; name: string; type: string; status: string; priority: string; description: string | null; plannedStart: string | null; plannedEnd: string | null; milestones: { name: string; status: string; dueDate: string | null }[]; tasks: { title: string; status: string; priority: string; dueAt: string | null }[]; budgetLines: { category: string; description: string; plannedAmount: string }[]; expenses: { category: string; description: string; amount: string; status: string }[] }[];
    orders: { orderNo: string; customerName: string | null; status: string; paymentStatus: string; totalAmount: string; currency: string; orderDate: string; items: { sku: string; productName: string | null; quantity: number }[] }[];
    quotations: { quoteNo: string; customerName: string | null; status: string; currency: string; total: string; validUntil: string | null; createdAt: string; items: { sku: string | null; description: string; quantity: number; unitPrice: string }[] }[];
    invoices: { invoiceNo: string; amount: string; amountPaid: string; status: string; issueDate: string; dueDate: string }[];
    payments: { invoiceNo: string; amount: string; paymentDate: string; paymentMethod: string }[];
    expenses: { expenseNo: string; description: string; amount: string; category: string; status: string; createdAt: string }[];
    enquiries: { name: string; company: string | null; country: string; need: string; message: string; status: string; createdAt: string }[];
  };
  delegates: {
    key: string;
    name: string;
    taskId: string | null;
    status: string;
    answer: string;
  }[];
}

export default function AgentsWorkspace() {
  const session = useSession();
  const client = useQueryClient();
  const allowed = session.permissions.includes("agents.use");
  const [selected, setSelected] = useState("orchestrator");
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<AgentResult | null>(null);
  const agents = useQuery({
    queryKey: ["agents"],
    queryFn: () => apiFetch<Agent[]>("/agents"),
    enabled: allowed,
  });
  const tasks = useQuery({
    queryKey: ["agents", "tasks"],
    queryFn: () => apiFetch<AgentTask[]>("/agents/tasks"),
    enabled: allowed,
  });
  const run = useMutation({
    mutationFn: () => apiFetch<AgentResult>(`/agents/${selected}/run`, {
      method: "POST",
      ...jsonBody({ prompt: prompt.trim() }),
    }),
    onSuccess: async (value) => {
      setResult(value);
      setPrompt("");
      await client.invalidateQueries({ queryKey: ["agents", "tasks"] });
    },
  });
  const active = agents.data?.find((agent) => agent.key === selected);

  if (!allowed) {
    return <section className="rounded-3xl border border-slate-200 bg-white p-8">
      <ShieldCheck className="mb-3 h-8 w-8 text-slate-500" />
      <h1 className="text-xl font-semibold text-slate-900">AI Agent access required</h1>
      <p className="mt-2 text-sm text-slate-600">Ask an administrator to grant the agents.use permission to your role.</p>
    </section>;
  }

  return <div className="space-y-6">
    <header className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-950 to-blue-950 p-6 text-white shadow-sm sm:p-8">
      <div className="flex items-start gap-4">
        <span className="rounded-2xl bg-white/10 p-3"><Sparkles className="h-7 w-7" /></span>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">MITRA · AGENTIC WORKSPACE</p>
          <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">Your specialist AI team</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-200">Select an agent, describe the task and receive a traceable result grounded in the company knowledge you are permitted to access.</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2 text-xs text-slate-200">
        <span className="rounded-full border border-white/20 px-3 py-1.5">15 specialist roles</span>
        <span className="rounded-full border border-white/20 px-3 py-1.5">Permission-scoped knowledge</span>
        <span className="rounded-full border border-white/20 px-3 py-1.5">Approval-gated sensitive actions</span>
      </div>
    </header>

    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold text-slate-900">Available agents</h2><p className="text-sm text-slate-500">Only agents permitted by your role are displayed.</p></div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{agents.data?.length ?? 0} available</span>
      </div>
      {agents.isLoading ? <p className="rounded-2xl border bg-white p-5 text-sm text-slate-500">Loading agents…</p> : null}
      {agents.isError ? <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">Unable to load agents. Please refresh or check your access.</p> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {agents.data?.map((agent) => <button key={agent.key} type="button" onClick={() => { setSelected(agent.key); setResult(null); }} className={"rounded-2xl border p-4 text-left transition hover:shadow-md " + (selected === agent.key ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100" : "border-slate-200 bg-white")}>
          <div className="flex items-start justify-between gap-3"><span className="rounded-xl bg-slate-100 p-2 text-slate-700"><Bot className="h-5 w-5" /></span>{agent.requiresApproval ? <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800">Approval required</span> : null}</div>
          <h3 className="mt-3 font-semibold text-slate-900">{agent.name}</h3>
          <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">{agent.purpose}</p>
          <p className="mt-2 text-sm leading-5 text-slate-600">{agent.description}</p>
        </button>)}
      </div>
    </section>

    <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.8fr)]">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-lg font-semibold text-slate-900">Start a task</h2>
        <p className="mt-1 text-sm text-slate-500">{active ? "Working with " + active.name : "Choose an available agent."}</p>
        <label htmlFor="agent-prompt" className="mt-5 block text-sm font-medium text-slate-700">Describe the task</label>
        <textarea id="agent-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} maxLength={8000} rows={5} placeholder="Describe your requirement, project, product or business question…" className="mt-2 w-full resize-y rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        {run.isError ? <p role="alert" className="mt-2 text-sm text-rose-700">{run.error instanceof Error ? run.error.message : "Agent task failed."}</p> : null}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4" />Sensitive actions remain approval-gated.</p>
          <button type="button" disabled={!active || prompt.trim().length < 2 || run.isPending} onClick={() => run.mutate()} className="inline-flex items-center gap-2 rounded-xl bg-[#153d70] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#1b579b] disabled:cursor-not-allowed disabled:opacity-50">
            {run.isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}Run agent
          </button>
        </div>
      </div>
      <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Execution boundaries</h2>
        <ul className="mt-3 space-y-3 text-sm text-slate-600">
          <li>✓ Knowledge is filtered by your permissions and workspace scope.</li>
          <li>✓ Stock, price, purchase, payment and customer-message mutations are disabled.</li>
          <li>✓ Sensitive actions require a separately approved workflow.</li>
        </ul>
      </aside>
    </section>

    {result ? <section className="rounded-3xl border border-blue-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Completed advisory task</p><h2 className="mt-1 text-lg font-semibold text-slate-900">{result.agent.name}</h2></div><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">{result.status}</span></div>
      <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-700">{result.answer}</div>
      {result.sources.length ? <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-slate-800">Knowledge sources</h3><ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">{result.sources.map((source) => <li key={source.documentId}>{source.title}</li>)}</ul></div> : null}
      {result.products.length ? <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-slate-800">Live catalogue matches</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{result.products.map((product) => <div key={product.id} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-semibold text-slate-800">{product.name}</p><p className="text-xs text-slate-500">{product.sku} · {product.salePrice} {product.currency}</p><p className="mt-1 text-xs text-slate-600">Available: {product.availableQuantity} · {product.stockStatus.replace("_", " ")}</p></div>)}</div></div> : null}
      {result.suppliers.length ? <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-slate-800">Supplier catalogue matches</h3><ul className="mt-2 space-y-1 text-xs text-slate-600">{result.suppliers.map((supplier, index) => <li key={supplier.productId + supplier.supplier + index}>{supplier.supplier} · {supplier.leadTimeDays == null ? "Lead time unknown" : supplier.leadTimeDays + " days"} · {supplier.minimumOrderQty == null ? "MOQ unknown" : "MOQ " + supplier.minimumOrderQty}{supplier.isPreferred ? " · Preferred" : ""}</li>)}</ul></div> : null}
      {result.businessContext.projects.length ? <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-slate-800">Assigned project context ({result.businessContext.projects.length})</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{result.businessContext.projects.map((project) => <div key={project.code} className="rounded-xl bg-slate-50 p-3"><p className="text-sm font-semibold text-slate-800">{project.code} · {project.name}</p><p className="mt-1 text-xs text-slate-600">{project.type} · {project.status} · {project.priority}</p><p className="mt-2 text-xs text-slate-600">{project.milestones.length} milestones · {project.tasks.length} tasks</p>{project.budgetLines.length || project.expenses.length ? <p className="mt-1 text-xs text-slate-500">{project.budgetLines.length} budget lines · {project.expenses.length} project expenses</p> : null}</div>)}</div></div> : null}
      {(result.businessContext.orders.length || result.businessContext.quotations.length || result.businessContext.invoices.length || result.businessContext.payments.length || result.businessContext.expenses.length || result.businessContext.enquiries.length) ? <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-slate-800">Permission-scoped business records</h3><div className="mt-2 grid gap-3 sm:grid-cols-2">
        {result.businessContext.orders.length ? <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-700">Recent orders ({result.businessContext.orders.length})</p><ul className="mt-2 space-y-1 text-xs text-slate-600">{result.businessContext.orders.slice(0,5).map((order) => <li key={order.orderNo}>{order.orderNo} · {order.status} · {order.paymentStatus} · {order.totalAmount} {order.currency}{order.customerName ? " · " + order.customerName : ""}</li>)}</ul></div> : null}
        {result.businessContext.quotations.length ? <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-700">Recent quotations ({result.businessContext.quotations.length})</p><ul className="mt-2 space-y-1 text-xs text-slate-600">{result.businessContext.quotations.slice(0,5).map((quote) => <li key={quote.quoteNo}>{quote.quoteNo} · {quote.status} · {quote.total} {quote.currency}{quote.customerName ? " · " + quote.customerName : ""} · {quote.items.length} items</li>)}</ul></div> : null}
        {result.businessContext.invoices.length ? <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-700">Invoices ({result.businessContext.invoices.length})</p><ul className="mt-2 space-y-1 text-xs text-slate-600">{result.businessContext.invoices.slice(0,5).map((invoice) => <li key={invoice.invoiceNo}>{invoice.invoiceNo} · {invoice.status} · {invoice.amountPaid}/{invoice.amount}</li>)}</ul></div> : null}
        {result.businessContext.payments.length ? <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-700">Recent invoice payments ({result.businessContext.payments.length})</p><ul className="mt-2 space-y-1 text-xs text-slate-600">{result.businessContext.payments.slice(0,5).map((payment, index) => <li key={payment.invoiceNo + payment.paymentDate + index}>{payment.invoiceNo} · {payment.amount} · {payment.paymentMethod} · {new Date(payment.paymentDate).toLocaleDateString()}</li>)}</ul></div> : null}
        {result.businessContext.expenses.length ? <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-700">Expenses ({result.businessContext.expenses.length})</p><ul className="mt-2 space-y-1 text-xs text-slate-600">{result.businessContext.expenses.slice(0,5).map((expense) => <li key={expense.expenseNo}>{expense.expenseNo} · {expense.category} · {expense.status} · {expense.amount}</li>)}</ul></div> : null}
        {result.businessContext.enquiries.length ? <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-700">Recent enquiries ({result.businessContext.enquiries.length})</p><ul className="mt-2 space-y-1 text-xs text-slate-600">{result.businessContext.enquiries.slice(0,5).map((enquiry, index) => <li key={enquiry.name + enquiry.createdAt + index}>{enquiry.name}{enquiry.company ? " · " + enquiry.company : ""} · {enquiry.country} · {enquiry.status} · {enquiry.need}</li>)}</ul></div> : null}
      </div></div> : null}
      {result.delegates.length ? <div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-slate-800">Specialist handoffs</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{result.delegates.map((delegate) => <div key={delegate.key} className="rounded-xl bg-slate-50 p-3"><div className="flex items-center justify-between gap-2"><p className="text-sm font-semibold text-slate-800">{delegate.name}</p><span className="text-xs text-slate-500">{delegate.status}</span></div><p className="mt-1 line-clamp-3 text-xs text-slate-600">{delegate.answer}</p></div>)}</div></div> : null}
    </section> : null}

    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold text-slate-900">Your recent tasks</h2><p className="text-sm text-slate-500">Only your own task history is shown.</p></div><Clock3 className="h-5 w-5 text-slate-400" /></div>
      {tasks.isLoading ? <p className="text-sm text-slate-500">Loading history…</p> : tasks.data?.length ? <div className="divide-y divide-slate-100">{tasks.data.map((task) => <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-800">{task.title}</p><p className="mt-1 text-xs text-slate-500">{task.agent.name} · {new Date(task.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">{task.status}</span></div>)}</div> : <p className="text-sm text-slate-500">No tasks yet. Choose an agent and start your first task.</p>}
    </section>
  </div>;
}
