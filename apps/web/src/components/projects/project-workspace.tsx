"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CircleAlert,
  Plus,
  Users,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, EmptyState, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";
import type {
  Page,
  ProjectAnalytics,
  ProjectDetail,
  ProjectMilestone,
  ProjectMilestoneStatus,
  ProjectMemberRole,
  ProjectPerson,
  ProjectStatus,
  WorkTaskSummary,
} from "@/lib/types";
import { TaskForm } from "@/components/work/work-forms";
import {
  formatDate,
  statusLabel,
  typeLabel,
  formatMoney,
} from "./projects-workspace";
import { ProjectForm } from "./project-form";
import { ProjectFinancials } from "./project-financials";
import { ProjectDailyReports } from "./project-daily-reports";

type ProjectAnalyticsEnvelope = ProjectAnalytics & {
  project: { id: string; code: string; name: string; status: ProjectStatus };
};

export function ProjectWorkspace({
  projectId,
  onBack,
}: {
  projectId: string;
  onBack: () => void;
}) {
  const user = useSession();
  const client = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const project = useQuery({
    queryKey: ["projects", projectId],
    queryFn: () => apiFetch<ProjectDetail>(`/projects/${projectId}`),
  });
  const tasks = useQuery({
    queryKey: ["projects", projectId, "tasks", 1],
    enabled: project.isSuccess,
    queryFn: () =>
      apiFetch<Page<WorkTaskSummary>>(
        `/work/tasks?projectId=${encodeURIComponent(projectId)}&page=1&limit=10`,
      ),
  });
  const canSeeFinance = user.permissions.includes("projects.finance");
  const analytics = useQuery({
    queryKey: ["projects", projectId, "analytics"],
    enabled: canSeeFinance && project.isSuccess,
    queryFn: () =>
      apiFetch<ProjectAnalyticsEnvelope>(`/projects/${projectId}/analytics`),
  });
  const current = project.data;
  const canEdit = Boolean(
    current &&
    (current.managerId === user.id ||
      user.permissions.includes("projects.manage")),
  );
  const update = useMutation({
    mutationFn: (value: Record<string, unknown>) =>
      apiFetch<ProjectDetail>(`/projects/${projectId}`, {
        method: "PATCH",
        ...jsonBody(value),
      }),
    onSuccess: async () => {
      toast.success("Project updated");
      setEditOpen(false);
      await client.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const changeStatus = useMutation({
    mutationFn: (status: ProjectStatus) =>
      apiFetch<ProjectDetail>(`/projects/${projectId}/status`, {
        method: "PATCH",
        ...jsonBody({ status }),
      }),
    onSuccess: async () => {
      toast.success("Project status updated");
      await client.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (project.isError || project.isPending || !current) {
    return (
      <main className="workspace-page">
        <Button type="button" variant="quiet" onClick={onBack}>
          <ArrowLeft /> Projects
        </Button>
        <QueryGate queries={[project]} label="Project workspace">
          <EmptyState title="Project unavailable">
            This project may have been removed or moved outside your access.
          </EmptyState>
        </QueryGate>
      </main>
    );
  }

  const nextMilestone = current.milestones.find(
    (milestone) =>
      milestone.status !== "COMPLETED" && milestone.status !== "CANCELLED",
  );
  const finance = analytics.data;

  return (
    <main className="workspace-page project-detail-page">
      <button type="button" className="project-back-link" onClick={onBack}>
        <ArrowLeft aria-hidden="true" /> Projects
      </button>
      <section className="project-detail-heading">
        <div>
          <p className="rail-label">
            {current.code} / {typeLabel(current.type)}
          </p>
          <h1>{current.name}</h1>
          <p>
            {current.description || "No project description has been added."}
          </p>
          <div className="project-heading-context">
            <span>{current.customer?.name ?? "Customer not linked"}</span>
            {current.location && <span>{current.location}</span>}
            <span>Manager: {current.manager?.fullName ?? "Private account"}</span>
            <span>Planned end: {formatDate(current.plannedEnd)}</span>
          </div>
        </div>
        <div className="project-heading-actions">
          <span
            className={`project-status status-${current.status.toLowerCase().replace("_", "-")}`}
          >
            {statusLabel(current.status)}
          </span>
          {canEdit && (
            <>
              <label className="project-status-control">
                <span className="sr-only">Change project status</span>
                <select
                  value={current.status}
                  disabled={changeStatus.isPending}
                  onChange={(event) =>
                    changeStatus.mutate(event.target.value as ProjectStatus)
                  }
                >
                  {(
                    [
                      "DRAFT",
                      "PLANNING",
                      "ACTIVE",
                      "ON_HOLD",
                      "COMPLETED",
                      "CANCELLED",
                    ] as ProjectStatus[]
                  ).map((status) => (
                    <option key={status} value={status}>
                      {statusLabel(status)}
                    </option>
                  ))}
                </select>
              </label>
              <Button variant="secondary" onClick={() => setEditOpen(true)}>
                Edit project
              </Button>
            </>
          )}
        </div>
      </section>

      <section className="project-metrics" aria-label="Project overview">
        <article>
          <span>Progress</span>
          <strong>{current.progressPercent}%</strong>
          <small>Weighted milestone completion</small>
          <div
            className="project-progress-track"
            role="progressbar"
            aria-label="Project progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={current.progressPercent}
          >
            <span style={{ width: `${current.progressPercent}%` }} />
          </div>
        </article>
        <article>
          <span>Schedule</span>
          <strong>
            {finance
              ? `${finance.schedule.overdueTasks + finance.schedule.overdueMilestones}`
              : formatDate(current.plannedEnd)}
          </strong>
          <small>
            {finance
              ? `${finance.schedule.overdueTasks} overdue tasks · ${finance.schedule.overdueMilestones} overdue milestones`
              : `${current._count.tasks} tasks · ${current.milestones.length} milestones`}
          </small>
        </article>
        <article>
          <span>Next milestone</span>
          <strong className="project-metric-title">
            {nextMilestone?.name ?? "Not scheduled"}
          </strong>
          <small>
            {nextMilestone
              ? formatDate(nextMilestone.dueDate)
              : "No upcoming milestone"}
          </small>
        </article>
        <article>
          <span>Project team</span>
          <strong>{current.members.length || 1}</strong>
          <small>Including project manager</small>
        </article>
        {canSeeFinance && (
          <article>
            <span>Contract value</span>
            <strong>
              {formatMoney(current.contractValue, current.currency)}
            </strong>
            <small>
              {finance
                ? `Forecast health: ${healthLabel(finance.health.status)}`
                : "Loading financial analysis"}
            </small>
          </article>
        )}
      </section>

      {canSeeFinance && (
        <ProjectFinancials
          projectId={projectId}
          canEdit={canEdit}
          canApprove={user.permissions.includes("projects.approve") && (user.roles.includes("Accountant") || user.roles.includes("Super Admin"))}
          userId={user.id}
          analytics={analytics}
        />
      )}

      <div className="project-overview-grid">
        <section
          className="project-panel project-tasks"
          aria-labelledby="project-tasks-heading"
        >
          <header>
            <div>
              <h2 id="project-tasks-heading">Tasks</h2>
              <p>Work attached to {current.code}</p>
            </div>
            {user.permissions.includes("tasks.write") && (
              <Button onClick={() => setTaskOpen(true)}>
                <Plus /> New task
              </Button>
            )}
          </header>
          <QueryGate queries={[tasks]} label="Project tasks">
            {tasks.data?.items.length ? (
              <>
                <div className="project-task-list">
                  {tasks.data.items.map((task) => (
                    <a
                      key={task.id}
                      href={`/work?task=${encodeURIComponent(task.id)}`}
                      className="project-task-row"
                    >
                      <span
                        className={`task-status task-status-${task.status.toLowerCase().replace("_", "-")}`}
                      >
                        {taskStatusLabel(task.status)}
                      </span>
                      <span className="project-task-title">{task.title}</span>
                      <span className="project-task-assignees">
                        {task.assignees
                          .map(({ user: assigned }) => assigned.fullName)
                          .join(", ") || "Unassigned"}
                      </span>
                      <span className="project-task-due">
                        {task.dueAt ? formatDate(task.dueAt) : "No due date"}
                      </span>
                    </a>
                  ))}
                </div>
                <p className="project-muted">
                  Showing {tasks.data.items.length} of {tasks.data.total} tasks.
                  Open the task register to see the rest.
                </p>
              </>
            ) : (
              <EmptyState title="No project tasks">
                Create the first task to connect day-to-day work with this
                project.
              </EmptyState>
            )}
          </QueryGate>
        </section>

        <MilestonePanel
          project={current}
          projectId={projectId}
          canManage={canEdit}
        />
        <TeamPanel
          project={current}
          projectId={projectId}
          canManage={canEdit}
        />
      </div>

      <ProjectDailyReports
        projectId={projectId}
        projectStatus={current.status}
        userId={user.id}
        canWrite={canEdit}
        canManage={user.permissions.includes("projects.manage") || current.managerId === user.id}
      />

      {finance?.health.reasons.length ? (
        <section
          className={`project-health-note health-${finance.health.status.toLowerCase()}`}
        >
          <CircleAlert aria-hidden="true" />
          <div>
            <strong>
              Calculated project health: {healthLabel(finance.health.status)}
            </strong>
            <ul>
              {finance.health.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {editOpen && canEdit && (
        <ProjectForm
          project={current}
          currentUserId={user.id}
          canLinkCustomer={user.permissions.includes("customers.read")}
          showFinancials={canSeeFinance}
          onClose={() => setEditOpen(false)}
          onSave={(value) => update.mutate(value)}
          isSaving={update.isPending}
        />
      )}
      {taskOpen && (
        <TaskDialog
          projectId={current.id}
          onClose={() => setTaskOpen(false)}
          onCreated={async () => {
            setTaskOpen(false);
            await client.invalidateQueries({
              queryKey: ["projects", projectId],
            });
            await client.invalidateQueries({
              queryKey: ["projects", projectId, "tasks"],
            });
            await client.invalidateQueries({
              queryKey: ["projects", projectId, "analytics"],
            });
            await client.invalidateQueries({ queryKey: ["projects", "list"] });
          }}
        />
      )}
    </main>
  );
}

function MilestonePanel({
  project,
  projectId,
  canManage,
}: {
  project: ProjectDetail;
  projectId: string;
  canManage: boolean;
}) {
  const client = useQueryClient();
  const [adding, setAdding] = useState(false);
  const update = useMutation({
    mutationFn: ({
      milestoneId,
      status,
    }: {
      milestoneId: string;
      status: ProjectMilestoneStatus;
    }) =>
      apiFetch<ProjectMilestone>(
        `/projects/${projectId}/milestones/${milestoneId}`,
        { method: "PATCH", ...jsonBody({ status }) },
      ),
    onSuccess: async () => {
      toast.success("Milestone updated");
      await client.invalidateQueries({ queryKey: ["projects", projectId] });
      await client.invalidateQueries({
        queryKey: ["projects", projectId, "analytics"],
      });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const create = useMutation({
    mutationFn: (value: Record<string, unknown>) =>
      apiFetch<ProjectMilestone>(`/projects/${projectId}/milestones`, {
        method: "POST",
        ...jsonBody(value),
      }),
    onSuccess: async () => {
      toast.success("Milestone added");
      setAdding(false);
      await client.invalidateQueries({ queryKey: ["projects", projectId] });
      await client.invalidateQueries({
        queryKey: ["projects", projectId, "analytics"],
      });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  return (
    <section
      className="project-panel project-milestones"
      aria-labelledby="project-milestones-heading"
    >
      <header>
        <div>
          <h2 id="project-milestones-heading">Milestones</h2>
          <p>{project.milestones.length} delivery checkpoints</p>
        </div>
        {canManage && (
          <Button
            variant="secondary"
            onClick={() => setAdding((value) => !value)}
          >
            <Plus /> Add milestone
          </Button>
        )}
      </header>
      {adding && canManage && (
        <form
          className="project-inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const dueDate = String(form.get("dueDate") ?? "");
            create.mutate({
              name: String(form.get("name") ?? "").trim(),
              description:
                String(form.get("description") ?? "").trim() || undefined,
              ...(dueDate && {
                dueDate: new Date(`${dueDate}T00:00:00`).toISOString(),
              }),
              weight: Number(form.get("weight") ?? 1),
            });
          }}
        >
          <label className="field">
            <span>Name</span>
            <input name="name" required minLength={2} maxLength={200} />
          </label>
          <div className="project-form-grid">
            <label className="field">
              <span>Due date</span>
              <input name="dueDate" type="date" />
            </label>
            <label className="field">
              <span>Progress weight</span>
              <input
                name="weight"
                type="number"
                min="1"
                max="100"
                defaultValue="1"
              />
            </label>
          </div>
          <label className="field">
            <span>Description</span>
            <input name="description" maxLength={2000} />
          </label>
          <Button disabled={create.isPending}>
            {create.isPending ? "Saving…" : "Save milestone"}
          </Button>
        </form>
      )}
      {project.milestones.length ? (
        <ol className="project-milestone-list">
          {project.milestones.map((milestone) => (
            <li
              key={milestone.id}
              className={`milestone-${milestone.status.toLowerCase().replace("_", "-")}`}
            >
              <span className="milestone-marker" aria-hidden="true">
                {milestone.status === "COMPLETED" ? (
                  <Check />
                ) : (
                  <CalendarClock />
                )}
              </span>
              <div className="milestone-content">
                <strong>{milestone.name}</strong>
                {milestone.description && <p>{milestone.description}</p>}
                <small>
                  {milestone.dueDate
                    ? `Due ${formatDate(milestone.dueDate)}`
                    : "No due date"}
                </small>
              </div>
              {canManage && (
                <label className="milestone-status-control">
                  <span className="sr-only">Status for {milestone.name}</span>
                  <select
                    value={milestone.status}
                    disabled={update.isPending}
                    onChange={(event) =>
                      update.mutate({
                        milestoneId: milestone.id,
                        status: event.target.value as ProjectMilestoneStatus,
                      })
                    }
                  >
                    <option value="PENDING">Pending</option>
                    <option value="IN_PROGRESS">In progress</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </label>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <EmptyState title="No milestones yet">
          Add delivery checkpoints to make upcoming work visible.
        </EmptyState>
      )}
    </section>
  );
}

function TeamPanel({
  project,
  projectId,
  canManage,
}: {
  project: ProjectDetail;
  projectId: string;
  canManage: boolean;
}) {
  const client = useQueryClient();
  const [userId, setUserId] = useState("");
  const [role, setRole] = useState<ProjectMemberRole>("ENGINEER");
  const people = useQuery({
    queryKey: ["projects", "people", "team-options"],
    enabled: canManage,
    queryFn: () => apiFetch<Page<ProjectPerson>>("/projects/people?limit=100"),
  });
  const members = project.members.filter(
    ({ userId: memberId }) => memberId !== project.managerId,
  );
  const add = useMutation({
    mutationFn: () =>
      apiFetch<ProjectDetail>(`/projects/${projectId}/members`, {
        method: "POST",
        ...jsonBody({ userId, role }),
      }),
    onSuccess: async () => {
      toast.success("Team member added");
      setUserId("");
      await client.invalidateQueries({ queryKey: ["projects", projectId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: (memberId: string) =>
      apiFetch<ProjectDetail>(`/projects/${projectId}/members/${memberId}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      toast.success("Team member removed");
      await client.invalidateQueries({ queryKey: ["projects", projectId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  return (
    <section
      className="project-panel project-team"
      aria-labelledby="project-team-heading"
    >
      <header>
        <div>
          <h2 id="project-team-heading">Project team</h2>
          <p>People assigned to this workspace</p>
        </div>
        <Users aria-hidden="true" />
      </header>
      {canManage && (
        <form
          className="project-team-form"
          onSubmit={(event) => {
            event.preventDefault();
            add.mutate();
          }}
        >
          <label className="sr-only" htmlFor="project-team-person">
            Add an employee
          </label>
          <select
            id="project-team-person"
            required
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
          >
            <option value="">Select an employee</option>
            {people.data?.items
              .filter(
                (person) =>
                  person.id !== project.managerId &&
                  !project.members.some(
                    (member) => member.userId === person.id,
                  ),
              )
              .map((person) => (
                <option key={person.id} value={person.id}>
                  {person.fullName} ·{" "}
                  {person.department?.name ??
                    person.branch?.name ??
                    person.email}
                </option>
              ))}
          </select>
          <label className="sr-only" htmlFor="project-team-role">
            Project role
          </label>
          <select
            id="project-team-role"
            value={role}
            onChange={(event) =>
              setRole(event.target.value as ProjectMemberRole)
            }
          >
            <option value="LEAD">Lead</option>
            <option value="ENGINEER">Engineer</option>
            <option value="TECHNICIAN">Technician</option>
            <option value="MEMBER">Member</option>
            <option value="OBSERVER">Observer</option>
          </select>
          <Button
            type="submit"
            variant="secondary"
            disabled={!userId || add.isPending}
          >
            <Plus /> Add
          </Button>
        </form>
      )}
      <ul className="project-team-list">
        <li>
          <span className="project-avatar">
            {initials(project.manager?.fullName ?? "?")}
          </span>
          <span>
            <strong>{project.manager?.fullName ?? "Private account"}</strong>
            <small>Project manager</small>
          </span>
        </li>
        {members.map(({ user: member, role: memberRole }) => (
          <li key={member.id}>
            <span className="project-avatar">{initials(member.fullName)}</span>
            <span>
              <strong>{member.fullName}</strong>
              <small>{memberRole.replace("_", " ")}</small>
            </span>
            {canManage && (
              <Button
                type="button"
                variant="quiet"
                disabled={remove.isPending}
                onClick={() => {
                  if (
                    window.confirm(
                      `Remove ${member.fullName} from this project?`,
                    )
                  )
                    remove.mutate(member.id);
                }}
              >
                Remove
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!members.length && (
        <p className="project-muted">
          The project manager is the only assigned team member.
        </p>
      )}
    </section>
  );
}

function TaskDialog({
  projectId,
  onClose,
  onCreated,
}: {
  projectId: string;
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="project-dialog task-dialog"
      onCancel={onClose}
    >
      <TaskForm
        projectId={projectId}
        onClose={onClose}
        onCreated={() => void onCreated()}
      />
    </dialog>
  );
}

function taskStatusLabel(status: WorkTaskSummary["status"]) {
  return {
    NOT_STARTED: "To do",
    IN_PROGRESS: "In progress",
    BLOCKED: "Blocked",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
  }[status];
}

function healthLabel(status: ProjectAnalytics["health"]["status"]) {
  return {
    GREEN: "On track",
    AMBER: "At risk",
    RED: "Critical",
    NOT_STARTED: "Not started",
    CLOSED: "Closed",
  }[status];
}

function initials(value: string) {
  return value
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
