"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useEffect, useRef, useState, type RefObject } from "react";
import { apiFetch } from "@/lib/api";
import type { NotificationPage } from "@/lib/types";
import { EmptyState, QueryGate } from "../ui";
import { NotificationItems } from "./notification-items";

export function NotificationDrawer({
  open,
  onClose,
  triggerRef,
}: {
  open: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const client = useQueryClient();
  const notifications = useQuery({
    queryKey: ["notifications", "drawer"],
    queryFn: () => apiFetch<NotificationPage>("/notifications?limit=10"),
    enabled: open,
  });
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["notifications"] });
  };
  const read = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/notifications/${id}/read`, { method: "POST" }),
    onSuccess: refresh,
  });
  const readAll = useMutation({
    mutationFn: () => apiFetch("/notifications/read-all", { method: "POST" }),
    onSuccess: refresh,
  });
  const deleteOne = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/notifications/${id}`, { method: "DELETE" }),
    onSuccess: refresh,
  });
  const deleteSelected = useMutation({
    mutationFn: async (ids: string[]) =>
      Promise.all(
        ids.map((id) => apiFetch(`/notifications/${id}`, { method: "DELETE" })),
      ),
    onSuccess: async () => {
      setSelectedIds(new Set());
      await refresh();
    },
  });
  const clearRead = useMutation({
    mutationFn: () =>
      apiFetch<{ deleted: number }>("/notifications/read", { method: "DELETE" }),
    onSuccess: async () => {
      setSelectedIds(new Set());
      await refresh();
    },
  });

  useEffect(() => {
    setPortalRoot(document.body);
  }, []);

  useEffect(() => {
    if (!open) {
      setSelectedIds(new Set());
      return;
    }
    closeButton.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose, open, triggerRef]);

  if (!open || !portalRoot) return null;
  return createPortal(
    <>
      <button
        className="notification-scrim"
        type="button"
        onClick={() => {
          onClose();
          triggerRef.current?.focus();
        }}
        aria-label="Close notifications"
      />
      <aside
        id="notification-drawer"
        className="notification-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notification-drawer-heading"
      >
        <header>
          <div>
            <h2 id="notification-drawer-heading">Notifications</h2>
            <span>{notifications.data?.unread ?? 0} unread</span>
          </div>
          <button
            ref={closeButton}
            type="button"
            onClick={() => {
              onClose();
              triggerRef.current?.focus();
            }}
            aria-label="Close notifications"
          >
            <X />
          </button>
        </header>
        <div className="notification-drawer-actions">
          <button
            type="button"
            onClick={() => readAll.mutate()}
            disabled={!notifications.data?.unread || readAll.isPending}
          >
            {readAll.isPending ? "Marking…" : "Mark all read"}
          </button>
          <button
            type="button"
            onClick={() => clearRead.mutate()}
            disabled={clearRead.isPending}
          >
            {clearRead.isPending ? "Clearing…" : "Clear read"}
          </button>
          <button
            type="button"
            onClick={() => deleteSelected.mutate([...selectedIds])}
            disabled={!selectedIds.size || deleteSelected.isPending}
          >
            {deleteSelected.isPending
              ? "Deleting…"
              : `Delete selected (${selectedIds.size})`}
          </button>
          <Link href="/notifications" onClick={onClose}>
            View history
          </Link>
        </div>
        <QueryGate queries={[notifications]} label="Notifications">
          {notifications.data?.items.length ? (
            <NotificationItems
              items={notifications.data.items}
              pendingId={read.variables}
              onRead={(id) => read.mutate(id)}
              selectedIds={selectedIds}
              onToggleSelection={(id) =>
                setSelectedIds((current) => {
                  const next = new Set(current);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                })
              }
              onDelete={(id) => deleteOne.mutate(id)}
              pendingDeleteId={deleteOne.variables}
            />
          ) : (
            <EmptyState title="No notifications">
              Account and workspace updates will appear here.
            </EmptyState>
          )}
        </QueryGate>
      </aside>
    </>,
    portalRoot,
  );
}
