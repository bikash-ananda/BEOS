"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import { EmptyState, PermissionState, QueryGate } from "../ui";
import { useSession } from "../session-boundary";

type EnquiryStatus = "NEW" | "CONTACTED" | "QUALIFIED" | "CLOSED" | "SPAM";
type Enquiry = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  country: string;
  need: string;
  message: string;
  lang: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
};
type EnquiryPage = {
  items: Enquiry[];
  total: number;
  page: number;
  limit: number;
};

const statuses: EnquiryStatus[] = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CLOSED",
  "SPAM",
];
const dateTime = new Intl.DateTimeFormat("en-NP", {
  dateStyle: "medium",
  timeStyle: "short",
});

export function EnquiriesWorkspace() {
  const user = useSession();
  const client = useQueryClient();
  const canManage = user.permissions.includes("enquiries.manage");
  const [filter, setFilter] = useState<EnquiryStatus | "">("");
  const enquiries = useQuery({
    queryKey: ["enquiries", filter],
    queryFn: () =>
      apiFetch<EnquiryPage>(
        `/enquiries?page=1&limit=50${filter ? `&status=${filter}` : ""}`,
      ),
    enabled: canManage,
  });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: EnquiryStatus }) =>
      apiFetch<Enquiry>(`/enquiries/${id}/status`, {
        method: "PATCH",
        ...jsonBody({ status }),
      }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["enquiries"] });
      toast.success("Enquiry status updated");
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Could not update enquiry",
      ),
  });

  if (!canManage) {
    return (
      <main className="workspace-page">
        <PermissionState title="Enquiry inbox unavailable">
          Your role does not include public enquiry access.
        </PermissionState>
      </main>
    );
  }

  return (
    <main className="workspace-page enquiry-page">
      <header className="page-heading">
        <div>
          <h1>Website enquiries</h1>
          <p>Review requests from the public site and track follow-up.</p>
        </div>
        <label className="enquiry-filter">
          <span>Status</span>
          <select
            value={filter}
            onChange={(event) =>
              setFilter(event.target.value as EnquiryStatus | "")
            }
          >
            <option value="">All statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {statusLabel(status)}
              </option>
            ))}
          </select>
        </label>
      </header>

      <QueryGate queries={[enquiries]} label="Website enquiries">
        {enquiries.data?.items.length ? (
          <section className="enquiry-list" aria-label="Enquiry records">
            <p className="enquiry-count">
              {enquiries.data.total}{" "}
              {enquiries.data.total === 1 ? "enquiry" : "enquiries"}
            </p>
            {enquiries.data.items.map((enquiry) => (
              <article className="enquiry-card" key={enquiry.id}>
                <div className="enquiry-card-heading">
                  <div>
                    <h2>{enquiry.need}</h2>
                    <p>
                      {enquiry.name} · {enquiry.country}
                      {enquiry.company ? ` · ${enquiry.company}` : ""}
                    </p>
                  </div>
                  <time dateTime={enquiry.createdAt}>
                    {dateTime.format(new Date(enquiry.createdAt))}
                  </time>
                </div>
                <a href={`mailto:${encodeURIComponent(enquiry.email)}`}>
                  {enquiry.email}
                </a>
                <p className="enquiry-message">{enquiry.message}</p>
                <div className="enquiry-card-footer">
                  <span
                    className={`enquiry-status status-${enquiry.status.toLowerCase()}`}
                  >
                    {statusLabel(enquiry.status)}
                  </span>
                  <label>
                    <span className="sr-only">Update enquiry status</span>
                    <select
                      value={enquiry.status}
                      disabled={update.isPending}
                      onChange={(event) =>
                        update.mutate({
                          id: enquiry.id,
                          status: event.target.value as EnquiryStatus,
                        })
                      }
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {statusLabel(status)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <EmptyState title="No enquiries in this view">
            New website requests will appear here after someone submits the
            public form.
          </EmptyState>
        )}
      </QueryGate>
    </main>
  );
}

function statusLabel(status: EnquiryStatus) {
  return status.charAt(0) + status.slice(1).toLowerCase();
}
