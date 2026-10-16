"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ContactRound, Plus, Search } from "lucide-react";
import { useDeferredValue, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import {
  Button,
  EmptyState,
  PermissionState,
  QueryGate,
} from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";
import type { Page } from "@/lib/types";

type CustomerStatus = "Active" | "Inactive" | "Blocked";
interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  status: CustomerStatus;
  createdAt: string;
}

interface CustomerFormValue {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  status: CustomerStatus;
}

const blankForm: CustomerFormValue = {
  name: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "Nepal",
  status: "Active",
};

const statuses: Array<CustomerStatus | ""> = [
  "",
  "Active",
  "Inactive",
  "Blocked",
];

export default function CustomersWorkspace() {
  const user = useSession();
  const client = useQueryClient();
  const canRead = user.permissions.includes("customers.read");
  const canWrite = user.permissions.includes("customers.write");
  const canManage = user.permissions.includes("customers.manage");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<CustomerStatus | "">("");
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerFormValue>(blankForm);
  const deferredSearch = useDeferredValue(search);

  const customers = useQuery({
    queryKey: ["customers", page, status, deferredSearch],
    enabled: canRead,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (status) params.set("status", status);
      if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
      return apiFetch<Page<Customer>>(`/customers?${params.toString()}`);
    },
  });

  const save = useMutation({
    mutationFn: (value: CustomerFormValue) => {
      const { status: customerStatus, ...details } = value;
      const body = {
        ...details,
        name: value.name.trim(),
        email: value.email.trim(),
        ...(canManage ? { status: customerStatus } : {}),
        phone: value.phone.trim() || undefined,
        address: value.address.trim() || undefined,
        city: value.city.trim() || undefined,
        country: value.country.trim() || undefined,
      };
      return editing
        ? apiFetch<Customer>(`/customers/${editing.id}`, {
            method: "PATCH",
            ...jsonBody(body),
          })
        : apiFetch<Customer>("/customers", {
            method: "POST",
            ...jsonBody(body),
          });
    },
    onSuccess: async () => {
      toast.success(editing ? "Customer updated" : "Customer created");
      setEditing(null);
      setShowForm(false);
      setForm(blankForm);
      await client.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const changeStatus = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: "activate" | "deactivate" | "block";
    }) => apiFetch<Customer>(`/customers/${id}/${action}`, { method: "POST" }),
    onSuccess: async () => {
      toast.success("Customer status updated");
      await client.invalidateQueries({ queryKey: ["customers"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  function openCreate() {
    setEditing(null);
    setForm(blankForm);
    setShowForm(true);
  }

  function openEdit(customer: Customer) {
    setEditing(customer);
    setShowForm(true);
    setForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone ?? "",
      address: customer.address ?? "",
      city: customer.city ?? "",
      country: customer.country ?? "",
      status: customer.status,
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save.mutate(form);
  }

  if (!canRead) {
    return (
      <main className="workspace-page">
        <PermissionState>
          Your role does not include access to customers.
        </PermissionState>
      </main>
    );
  }

  const totalPages = Math.max(1, Math.ceil((customers.data?.total ?? 0) / 25));

  return (
    <main className="workspace-page customers-page">
      <section className="page-heading">
        <div>
          <p className="rail-label">Mitra / Relationships</p>
          <h1>Customers</h1>
          <p>Keep customer contacts and delivery relationships in one place.</p>
        </div>
        {canWrite && (
          <Button onClick={openCreate}>
            <Plus /> Add customer
          </Button>
        )}
      </section>

      <section
        className="scope-register customer-register"
        aria-labelledby="customer-register-heading"
      >
        <header className="customer-register-header">
          <div>
            <h2 id="customer-register-heading">Customer register</h2>
            <p>{customers.data?.total ?? 0} customers in your workspace</p>
          </div>
          <div className="customer-filters">
            <label className="customer-search">
              <Search aria-hidden="true" />
              <span className="sr-only">Search customers</span>
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search name, email or city"
              />
            </label>
            <label className="customer-filter">
              <span className="sr-only">Filter customer status</span>
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as CustomerStatus | "");
                  setPage(1);
                }}
              >
                {statuses.map((value) => (
                  <option key={value || "all"} value={value}>
                    {value || "All statuses"}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        <QueryGate queries={[customers]} label="Customers">
          {customers.data?.items.length ? (
            <div className="customer-table-wrap">
              <table className="customer-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Contact</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Added</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {customers.data.items.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <strong>{customer.name}</strong>
                        <small>{customer.email}</small>
                      </td>
                      <td>
                        {customer.phone || (
                          <span className="customer-muted">No phone</span>
                        )}
                      </td>
                      <td>
                        {[customer.city, customer.country]
                          .filter(Boolean)
                          .join(", ") || (
                          <span className="customer-muted">Not provided</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`customer-status customer-status-${customer.status.toLowerCase()}`}
                        >
                          {customer.status}
                        </span>
                      </td>
                      <td>
                        {new Date(customer.createdAt).toLocaleDateString()}
                      </td>
                      <td className="customer-actions">
                        {canWrite && (
                          <Button
                            type="button"
                            variant="quiet"
                            onClick={() => openEdit(customer)}
                          >
                            Edit
                          </Button>
                        )}
                        {canManage && customer.status !== "Active" && (
                          <Button
                            type="button"
                            variant="quiet"
                            disabled={changeStatus.isPending}
                            onClick={() =>
                              changeStatus.mutate({
                                id: customer.id,
                                action: "activate",
                              })
                            }
                          >
                            Activate
                          </Button>
                        )}
                        {canManage && customer.status === "Active" && (
                          <>
                            <Button
                              type="button"
                              variant="quiet"
                              disabled={changeStatus.isPending}
                              onClick={() =>
                                changeStatus.mutate({
                                  id: customer.id,
                                  action: "deactivate",
                                })
                              }
                            >
                              Deactivate
                            </Button>
                            <Button
                              type="button"
                              variant="quiet"
                              disabled={changeStatus.isPending}
                              onClick={() =>
                                changeStatus.mutate({
                                  id: customer.id,
                                  action: "block",
                                })
                              }
                            >
                              Block
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <footer className="customer-pagination">
                <span>
                  Page {page} of {totalPages}
                </span>
                <div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={page <= 1 || customers.isFetching}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={page >= totalPages || customers.isFetching}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    Next
                  </Button>
                </div>
              </footer>
            </div>
          ) : (
            <EmptyState title="No customers found">
              {search || status
                ? "Try another search or status filter."
                : canWrite
                  ? "Add a customer to connect people with your projects."
                  : "Customers will appear here when available to your workspace."}
            </EmptyState>
          )}
        </QueryGate>
      </section>

      {canWrite && showForm && (
        <div
          className="customer-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setEditing(null);
              setShowForm(false);
              setForm(blankForm);
            }
          }}
        >
          <section
            className="customer-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-form-title"
          >
            <header>
              <div>
                <span className="customer-modal-icon">
                  <ContactRound />
                </span>
                <div>
                  <h2 id="customer-form-title">
                    {editing ? "Edit customer" : "Add customer"}
                  </h2>
                  <p>Customer information used across projects and delivery.</p>
                </div>
              </div>
              <button
                type="button"
                className="customer-modal-close"
                aria-label="Close"
                onClick={() => {
                  setEditing(null);
                  setShowForm(false);
                  setForm(blankForm);
                }}
              >
                ×
              </button>
            </header>
            <form onSubmit={submit}>
              <div className="customer-form-grid">
                <label>
                  Name
                  <input
                    required
                    minLength={2}
                    maxLength={160}
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                  />
                </label>
                <label>
                  Email
                  <input
                    required
                    type="email"
                    maxLength={254}
                    value={form.email}
                    onChange={(event) =>
                      setForm({ ...form, email: event.target.value })
                    }
                  />
                </label>
                <label>
                  Phone
                  <input
                    maxLength={40}
                    value={form.phone}
                    onChange={(event) =>
                      setForm({ ...form, phone: event.target.value })
                    }
                  />
                </label>
                <label>
                  City
                  <input
                    maxLength={100}
                    value={form.city}
                    onChange={(event) =>
                      setForm({ ...form, city: event.target.value })
                    }
                  />
                </label>
                <label>
                  Country
                  <input
                    maxLength={100}
                    value={form.country}
                    onChange={(event) =>
                      setForm({ ...form, country: event.target.value })
                    }
                  />
                </label>
                {canManage && (
                  <label>
                    Status
                    <select
                      value={form.status}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          status: event.target.value as CustomerStatus,
                        })
                      }
                    >
                      <option>Active</option>
                      <option>Inactive</option>
                      <option>Blocked</option>
                    </select>
                  </label>
                )}
                <label className="customer-address">
                  Address
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={form.address}
                    onChange={(event) =>
                      setForm({ ...form, address: event.target.value })
                    }
                  />
                </label>
              </div>
              <footer>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setEditing(null);
                    setShowForm(false);
                    setForm(blankForm);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                  {save.isPending
                    ? "Saving…"
                    : editing
                      ? "Save changes"
                      : "Create customer"}
                </Button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
