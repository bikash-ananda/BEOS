"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, Truck, CheckCircle2, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, PermissionState, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";

interface Order {
  id: string; orderNo: string; status: string; paymentStatus: string;
  totalAmount: string | number; currency: string; orderDate: string;
  shippingName: string | null; shippingPhone: string | null;
  shippingAddress: string | null; shippingCity: string | null;
  customer: { name: string; email: string; phone: string | null };
  items: Array<{ sku: string; productName: string | null; quantity: number; total: string | number }>;
  payments: Array<{ id: string; method: string; status: string; providerReference: string | null }>;
}

const money = (amount: string | number, currency: string) =>
  new Intl.NumberFormat("en-NP", { style: "currency", currency }).format(Number(amount));

export default function OrdersWorkspace() {
  const session = useSession();
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const canRead = session.permissions.includes("products.read");
  const canManage = session.permissions.includes("products.manage");
  const canConfirmPayment = session.permissions.includes("accounting.approve");
  const orders = useQuery({
    queryKey: ["sales-orders"],
    enabled: canRead,
    queryFn: () => apiFetch<Order[]>("/orders"),
  });
  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch<Order>("/orders/" + id + "/status", { method: "PATCH", ...jsonBody({ status }) }),
    onSuccess: async () => {
      toast.success("Order status updated");
      await client.invalidateQueries({ queryKey: ["sales-orders"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const paymentMutation = useMutation({
    mutationFn: ({ id, providerReference }: { id: string; providerReference: string }) =>
      apiFetch<Order>("/orders/" + id + "/confirm-payment", { method: "POST", ...jsonBody({ providerReference }) }),
    onSuccess: async () => {
      toast.success("Payment recorded");
      await client.invalidateQueries({ queryKey: ["sales-orders"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const filtered = useMemo(() => (orders.data ?? []).filter((order) =>
    [order.orderNo, order.customer.name, order.customer.email, order.status]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase())
  ), [orders.data, search]);

  if (!canRead) return <main className="workspace-page"><PermissionState>Your role does not include access to sales orders.</PermissionState></main>;

  return (
    <main className="workspace-page customers-page">
      <section className="page-heading">
        <div><p className="rail-label">MITRA / Commerce</p><h1>Sales & Orders</h1><p>Review customer orders, fulfil stock reservations and record verified payments.</p></div>
      </section>
      <section className="scope-register customer-register">
        <header className="customer-register-header">
          <div><h2>Order register</h2><p>{filtered.length} orders</p></div>
          <label className="customer-search"><Search /><span className="sr-only">Search orders</span><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order, customer or status" /></label>
        </header>
        <QueryGate queries={[orders]} label="Orders">
          {filtered.length ? (
            <div className="customer-table-wrap">
              <table className="customer-table">
                <thead><tr><th>Order</th><th>Customer / Delivery</th><th>Items</th><th>Total</th><th>Payment</th><th>Status / Actions</th></tr></thead>
                <tbody>{filtered.map((order) => (
                  <tr key={order.id}>
                    <td><strong>{order.orderNo}</strong><small>{new Date(order.orderDate).toLocaleString()}</small></td>
                    <td><strong>{order.shippingName || order.customer.name}</strong><small>{order.customer.email}</small><small>{[order.shippingAddress, order.shippingCity].filter(Boolean).join(", ")}</small><small>{order.shippingPhone || order.customer.phone}</small></td>
                    <td>{order.items.map((item) => <small key={item.sku}>{item.productName || item.sku} × {item.quantity}</small>)}</td>
                    <td><strong>{money(order.totalAmount, order.currency)}</strong></td>
                    <td><strong>{order.paymentStatus}</strong><small>{order.payments.map((payment) => payment.method + ": " + payment.status).join(", ")}</small>
                      {canConfirmPayment && order.paymentStatus !== "Paid" && <Button size="sm" variant="quiet" disabled={paymentMutation.isPending} onClick={() => {
                        const reference = window.prompt("Enter verified bank / COD receipt reference");
                        if (reference?.trim()) paymentMutation.mutate({ id: order.id, providerReference: reference.trim() });
                      }}>Record payment</Button>}
                    </td>
                    <td><strong>{order.status}</strong>
                      {canManage && <div className="customer-actions">
                        {order.status === "PENDING" && <Button size="sm" variant="quiet" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ id: order.id, status: "CONFIRMED" })}><CheckCircle2 /> Confirm</Button>}
                        {order.status === "CONFIRMED" && <Button size="sm" variant="quiet" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ id: order.id, status: "SHIPPED" })}><Truck /> Ship</Button>}
                        {order.status === "SHIPPED" && <Button size="sm" variant="quiet" disabled={statusMutation.isPending} onClick={() => statusMutation.mutate({ id: order.id, status: "DELIVERED" })}><CheckCircle2 /> Delivered</Button>}
                        {["PENDING", "CONFIRMED"].includes(order.status) && <Button size="sm" variant="quiet" disabled={statusMutation.isPending} onClick={() => {
                          if (window.confirm("Cancel this order and release its stock reservation?")) statusMutation.mutate({ id: order.id, status: "CANCELLED" });
                        }}><XCircle /> Cancel</Button>}
                      </div>}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <div className="empty-state"><p>No orders match this search.</p></div>}
        </QueryGate>
      </section>
    </main>
  );
}
