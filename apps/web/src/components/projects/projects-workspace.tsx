"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import {
  Button,
  EmptyState,
  PermissionState,
  QueryGate,
} from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";
import type {
  Page,
  ProjectListItem,
  ProjectPriority,
  ProjectStatus,
  ProjectType,
} from "@/lib/types";
import { ProjectWorkspace } from "./project-workspace";
import { ProjectForm } from "./project-form";

const statusOptions: Array<{ value: ProjectStatus | ""; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "DRAFT", label: "Draft" },
  { value: "PLANNING", label: "Planning" },
  { value: "ACTIVE", label: "Active" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

const typeOptions: Array<{ value: ProjectType | ""; label: string }> = [
  { value: "", label: "All types" },
  { value: "ENGINEERING", label: "Engineering" },
  { value: "SOFTWARE", label: "Software" },
  { value: "CONSTRUCTION", label: "Construction" },
  { value: "AGRICULTURE", label: "Agriculture" },
  { value: "IOT", label: "IoT" },
  { value: "AI", label: "AI" },
  { value: "RESEARCH", label: "Research" },
  { value: "OTHER", label: "Other" },
];

type ProjectPortfolio = {
  canSeeFinance: boolean;
  summary: {
    totalProjects: number; activeProjects: number; onHoldProjects: number;
    completedProjects: number; overdueProjects: number; overdueTasks: number;
    pendingCosts: number; approvedCosts: number;
    pendingCostAmount?: number; approvedCostAmount?: number;
  };
};

export default function ProjectsWorkspace() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const projectId = searchParams.get("project");
  if (projectId) {
    return (
      <ProjectWorkspace
        projectId={projectId}
        onBack={() => router.push("/projects")}
      />
    );
  }
  return <ProjectRegister />;
}

function ProjectRegister() {
  const user = useSession();
  const router = useRouter();
  const client = useQueryClient();
  const canRead = user.permissions.includes("projects.read");
  const canCreate = user.permissions.includes("projects.write");
  const canLinkCustomer = user.permissions.includes("customers.read");
  const showFinancials = user.permissions.includes("projects.finance");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<ProjectStatus | "">("");
  const [type, setType] = useState<ProjectType | "">("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const deferredSearch = useDeferredValue(search);
  const projects = useQuery({
    queryKey: ["projects", "list", page, status, type, deferredSearch],
    enabled: canRead,
    queryFn: () => {
      const params = new URLSearchParams({ page: String(page), limit: "25" });
      if (status) params.set("status", status);
      if (type) params.set("type", type);
      if (deferredSearch) params.set("search", deferredSearch);
      return apiFetch<Page<ProjectListItem>>(`/projects?${params.toString()}`);
    },
  });
  const portfolio = useQuery({
    queryKey: ["projects", "portfolio", status, type, deferredSearch],
    enabled: canRead,
    queryFn: () => {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (type) params.set("type", type);
      if (deferredSearch) params.set("search", deferredSearch);
      return apiFetch<ProjectPortfolio>(`/projects/portfolio?${params.toString()}` as const);
    },
  });
  const create = useMutation({
    mutationFn: (value: Record<string, unknown>) =>
      apiFetch<ProjectListItem>("/projects", {
        method: "POST",
        ...jsonBody(value),
      }),
    onSuccess: async (project) => {
      toast.success("Project created");
      setCreateOpen(false);
      await client.invalidateQueries({ queryKey: ["projects"] });
      router.push(`/projects?project=${encodeURIComponent(project.id)}`);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (!canRead) {
    return (
      <main className="workspace-page">
        <PermissionState>
          Your role does not include access to projects.
        </PermissionState>
      </main>
    );
  }

  const totalPages = Math.max(1, Math.ceil((projects.data?.total ?? 0) / 25));

  return (
    <main className="workspace-page projects-page">
      <section className="page-heading">
        <div>
          <p className="rail-label">Mitra / Project delivery</p>
          <h1>Projects</h1>
          <p>
            Plan engineering work, track delivery, and keep each team in
            context.
          </p>
        </div>
        {canCreate && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus /> Create project
          </Button>
        )}
      </section>

      <section
        className="scope-register project-register"
        aria-labelledby="project-register-heading"
      >
        <header className="project-register-header">
          <div>
            <h2 id="project-register-heading">Project register</h2>
            <p>{projects.data?.total ?? 0} projects in your access scope</p>
          </div>
          <div className="project-filters">
            <label className="project-search">
              <Search aria-hidden="true" />
              <span className="sr-only">Search projects</span>
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search code or project name"
              />
            </label>
            <label className="project-filter">
              <span className="sr-only">Filter project status</span>
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as ProjectStatus | "");
                  setPage(1);
                }}
              >
                {statusOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="project-filter">
              <span className="sr-only">Filter project type</span>
              <select
                value={type}
                onChange={(event) => {
                  setType(event.target.value as ProjectType | "");
                  setPage(1);
                }}
              >
                {typeOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </header>

        <QueryGate queries={[projects]} label="Projects">
          {projects.data?.items.length ? (
            <>
              <div className="project-table-wrap">
                <table className="project-table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Customer</th>
                      <th>Manager</th>
                      <th>Status</th>
                      <th>Progress</th>
                      <th>Planned end</th>
                      {showFinancials && <th>Contract value</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {projects.data.items.map((project) => (
                      <tr key={project.id}>
                        <td>
                          <Link
                            href={`/projects?project=${encodeURIComponent(project.id)}`}
                            className="project-table-link"
                          >
                            <span className="project-code">{project.code}</span>
                            <strong>{project.name}</strong>
                            <small>
                              {typeLabel(project.type)} ·{" "}
                              {priorityLabel(project.priority)}
                            </small>
                          </Link>
                        </td>
                        <td>
                          {project.customer?.name ?? (
                            <span className="project-muted">Not linked</span>
                          )}
                        </td>
                        <td>{project.manager?.fullName ?? <span className="project-muted">Private account</span>}</td>
                        <td>
                          <span
                            className={`project-status status-${project.status.toLowerCase().replace("_", "-")}`}
                          >
                            {statusLabel(project.status)}
                          </span>
                          {project.isLate && (
                            <span className="project-late-label">
                              Past planned end
                            </span>
                          )}
                        </td>
                        <td>
                          <div className="project-progress-cell">
                            <strong>{project.progressPercent}%</strong>
                            <span className="project-progress-track">
                              <span
                                style={{ width: `${project.progressPercent}%` }}
                              />
                            </span>
                          </div>
                        </td>
                        <td>{formatDate(project.plannedEnd)}</td>
                        {showFinancials && (
                          <td>{formatMoney(project.contractValue, "NPR")}</td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer className="project-pagination">
                <span>
                  Page {page} of {totalPages}
                </span>
                <div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={page <= 1 || projects.isFetching}
                    onClick={() => setPage((value) => Math.max(1, value - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={page >= totalPages || projects.isFetching}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    Next
                  </Button>
                </div>
              </footer>
            </>
          ) : (
            <EmptyState title="No projects found">
              {search || status || type
                ? "Try a different search or filter."
                : canCreate
                  ? "Create the first project to start a shared delivery workspace."
                  : "Projects you manage or join will appear here."}
            </EmptyState>
          )}
        </QueryGate>
      </section>
      {createOpen && (
        <ProjectForm
          currentUserId={user.id}
          canLinkCustomer={canLinkCustomer}
          showFinancials={showFinancials}
          onClose={() => setCreateOpen(false)}
          onSave={(value) => create.mutate(value)}
          isSaving={create.isPending}
        />
      )}
    </main>
  );
}

function PortfolioMetric({ label, value, detail, tone }: { label: string; value: number; detail: string; tone?: boolean }) {
  return <article className={"project-portfolio-metric" + (tone ? " is-warning" : "")}><span>{label}</span><strong>{new Intl.NumberFormat("en-NP").format(value)}</strong><small>{detail}</small></article>;
}

export function statusLabel(status: ProjectStatus) {
  return {
    DRAFT: "Draft",
    PLANNING: "Planning",
    ACTIVE: "Active",
    ON_HOLD: "On hold",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
  }[status];
}

export function typeLabel(type: ProjectType) {
  return {
    ENGINEERING: "Engineering",
    SOFTWARE: "Software",
    CONSTRUCTION: "Construction",
    AGRICULTURE: "Agriculture",
    IOT: "IoT",
    AI: "AI",
    RESEARCH: "Research",
    OTHER: "Other",
  }[type];
}

export function priorityLabel(priority: ProjectPriority) {
  return { LOW: "Low", NORMAL: "Normal", HIGH: "High", CRITICAL: "Critical" }[
    priority
  ];
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "Not planned";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not planned";
  return new Intl.DateTimeFormat("en-NP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function formatMoney(
  value: number | undefined | null,
  currency = "NPR",
) {
  if (value == null) return "Not set";
  return `${currency} ${new Intl.NumberFormat("en-NP", { maximumFractionDigits: 2 }).format(value)}`;
}
