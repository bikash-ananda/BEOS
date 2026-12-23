"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Plus, Warehouse, Truck, Boxes } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, PermissionState, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";

interface Supplier { id: string; code: string; name: string; email: string | null; phone: string | null; isActive: boolean }
interface WarehouseRecord { id: string; code: string; name: string; location: string; capacity: number }
interface PurchaseOrder { id: string; purchaseNo: string; status: string; currency: string; total: string | number; createdAt: string; supplier: { name: string }; warehouse: { name: string }; items: Array<{ orderedQty: number; receivedQty: number; product: { sku: string; name: string } }> }
interface Alert { productId: string; sku: string; name: string; available: number; onHand: number; reserved: number; reorderLevel: number }
interface Movement { id: string; type: string; quantity: number; reference: string | null; createdAt: string; product: { sku: string; name: string }; warehouse: { name: string } | null }

export default function InventoryWorkspace() {
  const session = useSession();
  const client = useQueryClient();
  const canRead = session.permissions.includes("inventory.read");
  const canWrite = session.permissions.includes("procurement.write");
  const [showSupplier, setShowSupplier] = useState(false);
  const [supplier, setSupplier] = useState({ code: "", name: "", contactName: "", email: "", phone: "", address: "", city: "" });
  const suppliers = useQuery({ queryKey: ["inventory-suppliers"], enabled: canRead, queryFn: () => apiFetch<Supplier[]>("/inventory/suppliers") });
  const warehouses = useQuery({ queryKey: ["inventory-warehouses"], enabled: canRead, queryFn: () => apiFetch<WarehouseRecord[]>("/inventory/warehouses") });
  const purchases = useQuery({ queryKey: ["inventory-purchases"], enabled: canRead, queryFn: () => apiFetch<PurchaseOrder[]>("/inventory/purchase-orders") });
  const alerts = useQuery({ queryKey: ["inventory-reorder-alerts"], enabled: canRead, queryFn: () => apiFetch<{ items: Alert[]; total: number }>("/inventory/reorder-alerts") });
  const ledger = useQuery({ queryKey: ["inventory-ledger"], enabled: canRead, queryFn: () => apiFetch<Movement[]>("/inventory/stock-ledger") });
  const createSupplier = useMutation({
    mutationFn: () => apiFetch<Supplier>("/inventory/suppliers", { method: "POST", ...jsonBody(supplier) }),
    onSuccess: async () => {
      toast.success("Supplier created");
      setSupplier({ code: "", name: "", contactName: "", email: "", phone: "", address: "", city: "" });
      setShowSupplier(false);
      await client.invalidateQueries({ queryKey: ["inventory-suppliers"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function submitSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createSupplier.mutate();
  }

  if (!canRead) return <main className="workspace-page"><PermissionState>Your role does not include access to inventory.</PermissionState></main>;

  return (
    <main className="workspace-page customers-page">
      <section className="page-heading">
        <div><p className="rail-label">MITRA / Supply chain</p><h1>Inventory & Procurement</h1><p>Manage suppliers, warehouse stock, purchasing, stock movements and replenishment alerts.</p></div>
        {canWrite && <Button onClick={() => setShowSupplier((value) => !value)}><Plus /> Add supplier</Button>}
      </section>
      {showSupplier && canWrite && (
        <section className="scope-register customer-register">
          <h2>New supplier</h2>
          <form className="customer-form-grid" onSubmit={submitSupplier}>
            <label>Supplier code *<input required maxLength={40} value={supplier.code} onChange={(e) => setSupplier({ ...supplier, code: e.target.value })} /></label>
            <label>Supplier name *<input required maxLength={200} value={supplier.name} onChange={(e) => setSupplier({ ...supplier, name: e.target.value })} /></label>
            <label>Contact person<input maxLength={160} value={supplier.contactName} onChange={(e) => setSupplier({ ...supplier, contactName: e.target.value })} /></label>
            <label>Email<input type="email" value={supplier.email} onChange={(e) => setSupplier({ ...supplier, email: e.target.value })} /></label>
            <label>Phone<input value={supplier.phone} onChange={(e) => setSupplier({ ...supplier, phone: e.target.value })} /></label>
            <label>City<input value={supplier.city} onChange={(e) => setSupplier({ ...supplier, city: e.target.value })} /></label>
            <label className="customer-form-wide">Address<input value={supplier.address} onChange={(e) => setSupplier({ ...supplier, address: e.target.value })} /></label>
            <div className="customer-form-actions"><Button type="submit" disabled={createSupplier.isPending}>Save supplier</Button><Button type="button" variant="quiet" onClick={() => setShowSupplier(false)}>Cancel</Button></div>
          </form>
        </section>
      )}
      <section className="workspace-metric-grid">
        <article className="workspace-metric-card"><Warehouse /><span>Active warehouses</span><strong>{warehouses.data?.length ?? "—"}</strong></article>
        <article className="workspace-metric-card"><Truck /><span>Suppliers</span><strong>{suppliers.data?.length ?? "—"}</strong></article>
        <article className="workspace-metric-card"><AlertTriangle /><span>Reorder alerts</span><strong>{alerts.data?.total ?? "—"}</strong></article>
        <article className="workspace-metric-card"><Boxes /><span>Recent movements</span><strong>{ledger.data?.length ?? "—"}</strong></article>
      </section>
      <div className="workspace-register-grid">
        <section className="scope-register customer-register">
          <header className="customer-register-header"><div><h2>Suppliers</h2><p>Approved company suppliers</p></div></header>
          <QueryGate queries={[suppliers]} label="Suppliers">
            <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Code / Name</th><th>Contact</th><th>Status</th></tr></thead><tbody>{(suppliers.data ?? []).map((item) => <tr key={item.id}><td><strong>{item.name}</strong><small>{item.code}</small></td><td><small>{item.email || "—"}</small><small>{item.phone || "—"}</small></td><td>{item.isActive ? "Active" : "Inactive"}</td></tr>)}</tbody></table></div>
          </QueryGate>
        </section>
        <section className="scope-register customer-register">
          <header className="customer-register-header"><div><h2>Warehouses</h2><p>Stock holding locations</p></div></header>
          <QueryGate queries={[warehouses]} label="Warehouses">
            <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Warehouse</th><th>Location</th><th>Capacity</th></tr></thead><tbody>{(warehouses.data ?? []).map((item) => <tr key={item.id}><td><strong>{item.name}</strong><small>{item.code}</small></td><td>{item.location}</td><td>{item.capacity}</td></tr>)}</tbody></table></div>
          </QueryGate>
        </section>
      </div>
      <section className="scope-register customer-register">
        <header className="customer-register-header"><div><h2>Reorder alerts</h2><p>Published products at or below their configured reorder level</p></div></header>
        <QueryGate queries={[alerts]} label="Reorder alerts">
          {alerts.data?.items.length ? <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Product</th><th>On hand</th><th>Reserved</th><th>Available</th><th>Reorder level</th></tr></thead><tbody>{alerts.data.items.map((item) => <tr key={item.productId}><td><strong>{item.name}</strong><small>{item.sku}</small></td><td>{item.onHand}</td><td>{item.reserved}</td><td><strong>{item.available}</strong></td><td>{item.reorderLevel}</td></tr>)}</tbody></table></div> : <p className="empty-state">No reorder alerts.</p>}
        </QueryGate>
      </section>
      <section className="scope-register customer-register">
        <header className="customer-register-header"><div><h2>Purchase orders</h2><p>Procurement and receiving status</p></div></header>
        <QueryGate queries={[purchases]} label="Purchase orders">
          <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>PO number</th><th>Supplier</th><th>Warehouse</th><th>Items</th><th>Status</th></tr></thead><tbody>{(purchases.data ?? []).map((item) => <tr key={item.id}><td><strong>{item.purchaseNo}</strong><small>{new Date(item.createdAt).toLocaleDateString()}</small></td><td>{item.supplier.name}</td><td>{item.warehouse.name}</td><td>{item.items.map((line) => <small key={line.product.sku}>{line.product.sku} · {line.receivedQty}/{line.orderedQty}</small>)}</td><td>{item.status}</td></tr>)}</tbody></table></div>
        </QueryGate>
      </section>
      <section className="scope-register customer-register">
        <header className="customer-register-header"><div><h2>Stock ledger</h2><p>Latest immutable inbound, outbound and adjustment movements</p></div></header>
        <QueryGate queries={[ledger]} label="Stock ledger">
          <div className="customer-table-wrap"><table className="customer-table"><thead><tr><th>Date</th><th>Product</th><th>Warehouse</th><th>Movement</th><th>Quantity</th><th>Reference</th></tr></thead><tbody>{(ledger.data ?? []).map((item) => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString()}</td><td><strong>{item.product.name}</strong><small>{item.product.sku}</small></td><td>{item.warehouse?.name ?? "—"}</td><td>{item.type}</td><td>{item.quantity > 0 ? "+" : ""}{item.quantity}</td><td>{item.reference ?? "—"}</td></tr>)}</tbody></table></div>
        </QueryGate>
      </section>
    </main>
  );
}
