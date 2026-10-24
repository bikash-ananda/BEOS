"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import { copyText } from "@/lib/clipboard";
import type { Branch, Department, ManagedUser, Role } from "@/lib/types";
import { useSession } from "../session-boundary";
import { Button, Field, QueryGate } from "../ui";

export function UserEditor({
  user,
  onClose,
}: {
  user: ManagedUser;
  onClose: () => void;
}) {
  const actor = useSession();
  const isSuperAdmin = actor.roles.includes("Super Admin");
  const client = useQueryClient();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [resetLink, setResetLink] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: user.fullName,
    email: user.email,
    branchId: user.branch?.id ?? "",
    departmentId: user.department?.id ?? "",
    roleIds: user.roles.map(({ id }) => id),
    isActive: user.isActive,
  });
  const roles = useQuery({
    queryKey: ["roles"],
    queryFn: () => apiFetch<Role[]>("/identity/roles"),
  });
  const branches = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/identity/branches"),
  });
  const departments = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiFetch<Department[]>("/identity/departments"),
  });
  useEffect(() => {
    headingRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  const save = useMutation({
    mutationFn: () =>
      apiFetch(`/identity/users/${user.id}`, {
        method: "PATCH",
        ...jsonBody({
          ...form,
          branchId: form.branchId || null,
          departmentId: form.departmentId || null,
        }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["users"] });
      toast.success("User updated");
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });
  const reset = useMutation({
    mutationFn: () =>
      apiFetch<{ token: string }>("/identity/password-resets", {
        method: "POST",
        ...jsonBody({ email: user.email }),
      }),
    onSuccess: async ({ token }) => {
      const link = `${location.origin}/reset-password?token=${encodeURIComponent(token)}`;
      setResetLink(link);
      const copied = await copyText(link);
      if (copied) toast.success("Password reset link copied");
      else toast.warning("Reset link created. Copy the link shown below.");
    },
    onError: (error) => toast.error(error.message),
  });
  const approve = useMutation({
    mutationFn: () =>
      apiFetch(`/identity/users/${user.id}/approve`, {
        method: "POST",
        ...jsonBody({ roleIds: form.roleIds }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["users"] });
      toast.success("Account approved");
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });
  const reject = useMutation({
    mutationFn: () =>
      apiFetch(`/identity/users/${user.id}/reject`, { method: "POST" }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["users"] });
      toast.success("Registration rejected");
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: () =>
      apiFetch(`/identity/users/${user.id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["users"] });
      toast.success("Account access removed");
      onClose();
    },
    onError: (error) => toast.error(error.message),
  });
  function toggleRole(id: string) {
    setForm((value) => ({
      ...value,
      roleIds: value.roleIds.includes(id)
        ? value.roleIds.filter((item) => item !== id)
        : [...value.roleIds, id],
    }));
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    save.mutate();
  }

  return (
    <aside
      id="user-editor"
      className="edit-drawer"
      aria-label={`Manage ${user.fullName}`}
    >
      <h2 ref={headingRef} tabIndex={-1}>
        Manage {user.fullName}
      </h2>
      <QueryGate
        queries={[roles, branches, departments]}
        label="Account options"
      >
        <form className="stack-form" onSubmit={submit}>
          <Field
            required
            label="Full name"
            maxLength={120}
            value={form.fullName}
            onChange={(event) =>
              setForm({ ...form, fullName: event.target.value })
            }
          />
          <Field
            required
            type="email"
            label="Email"
            maxLength={254}
            value={form.email}
            onChange={(event) =>
              setForm({ ...form, email: event.target.value })
            }
          />
          <label className="field">
            <span>Branch</span>
            <select
              value={form.branchId}
              onChange={(event) =>
                setForm({
                  ...form,
                  branchId: event.target.value,
                  departmentId: "",
                })
              }
            >
              <option value="">Company-wide</option>
              {branches.data
                ?.filter((branch) => branch.isActive)
                .map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="field">
            <span>Department</span>
            <select
              value={form.departmentId}
              disabled={!form.branchId}
              onChange={(event) =>
                setForm({ ...form, departmentId: event.target.value })
              }
            >
              <option value="">No department</option>
              {departments.data
                ?.filter(
                  (department) =>
                    department.isActive &&
                    department.branchId === form.branchId,
                )
                .map((department) => (
                  <option key={department.id} value={department.id}>
                    {department.name}
                  </option>
                ))}
            </select>
          </label>
          <fieldset className="check-grid">
            <legend>
              {user.accountStatus === "PENDING"
                ? "Select role to assign on approval"
                : "Roles"}
            </legend>
            {roles.data
              ?.filter(
                (role) =>
                  user.email.toLowerCase() ===
                    "bikashengineering100@gmail.com" ||
                  role.name !== "Super Admin",
              )
              .map((role) => (
                <label key={role.id}>
                  <input
                    type="checkbox"
                    checked={form.roleIds.includes(role.id)}
                    onChange={() => toggleRole(role.id)}
                  />
                  <span>
                    <strong>{role.name}</strong>
                  </span>
                </label>
              ))}
          </fieldset>
          {user.accountStatus === "APPROVED" && (
            <label className="switch-row">
              <input
                type="checkbox"
                checked={form.isActive}
                disabled={!isSuperAdmin && !user.isActive}
                onChange={(event) =>
                  setForm({ ...form, isActive: event.target.checked })
                }
              />
              <span>
                {form.isActive
                  ? "Account access is active"
                  : "Account access is disabled"}
              </span>
            </label>
          )}
          {!user.isActive && !isSuperAdmin && (
            <p className="form-help">
              Only a Super Admin can approve and reactivate this account.
            </p>
          )}
          <div className="form-actions">
            {user.accountStatus === "APPROVED" && (
              <Button disabled={save.isPending || !form.roleIds.length}>
                {save.isPending ? "Saving…" : "Save changes"}
              </Button>
            )}
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
          </div>
          {isSuperAdmin && user.accountStatus === "PENDING" && (
            <p className="form-help">
              This email has been verified. Choose one or more roles before
              approving access.
            </p>
          )}
          {isSuperAdmin && user.accountStatus === "PENDING" && (
            <Button
              type="button"
              variant="secondary"
              disabled={approve.isPending || !form.roleIds.length}
              onClick={() => approve.mutate()}
            >
              {approve.isPending ? "Approving…" : "Approve and assign role"}
            </Button>
          )}
          {isSuperAdmin && user.accountStatus === "PENDING" && (
            <Button
              type="button"
              variant="danger"
              disabled={reject.isPending || approve.isPending}
              onClick={() => {
                if (
                  window.confirm(
                    `Reject the registration for ${user.email}? They will not be able to sign in.`,
                  )
                ) {
                  reject.mutate();
                }
              }}
            >
              {reject.isPending ? "Rejecting…" : "Reject registration"}
            </Button>
          )}
          {user.accountStatus === "APPROVED" &&
            !user.roles.some(({ name }) => name === "Super Admin") && (
              <Button
                type="button"
                variant="quiet"
                disabled={reset.isPending}
                onClick={() => reset.mutate()}
              >
                {reset.isPending
                  ? "Creating reset link…"
                  : "Create password reset link"}
              </Button>
            )}
          {resetLink && (
            <div className="generated-link" role="status">
              <label htmlFor="latest-reset-link">
                Latest password reset link
              </label>
              <input
                id="latest-reset-link"
                readOnly
                value={resetLink}
                onFocus={(event) => event.target.select()}
              />
              <Button
                type="button"
                variant="secondary"
                onClick={async () => {
                  const copied = await copyText(resetLink);
                  if (copied) toast.success("Reset link copied");
                  else toast.error("Select and copy the link manually");
                }}
              >
                Copy again
              </Button>
            </div>
          )}
          {isSuperAdmin &&
            actor.id !== user.id &&
            !user.roles.some(({ name }) => name === "Super Admin") && (
              <div className="account-removal">
                <p>
                  Removing access revokes active sessions and keeps business
                  records and audit history.
                </p>
                <Button
                  type="button"
                  variant="danger"
                  disabled={remove.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        `Remove BEOS login access for ${user.fullName}? Business records and audit history will be retained.`,
                      )
                    ) {
                      remove.mutate();
                    }
                  }}
                >
                  {remove.isPending
                    ? "Removing access…"
                    : "Remove account access"}
                </Button>
              </div>
            )}
        </form>
      </QueryGate>
    </aside>
  );
}
