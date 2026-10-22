"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarPlus,
  CheckSquare,
  Columns3,
  ListChecks,
  Search,
} from "lucide-react";
import { useDeferredValue, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type {
  MeetingDetail,
  MeetingSummary,
  Page,
  TaskPriority,
  TaskStatus,
  WorkTaskDetail,
  WorkTaskSummary,
} from "@/lib/types";
import { useWorkspaceLive } from "@/lib/workspace-live";
import { useSession } from "../session-boundary";
import { Button, EmptyState, PermissionState, QueryGate } from "../ui";
import { MeetingRecord } from "./record-detail";
import { TaskRecord } from "./task-record";
import { MeetingForm, TaskForm } from "./work-forms";

type Focus = { type: "meeting" | "task"; id: string } | null;
const dateTime = new Intl.DateTimeFormat("en-NP", {
  dateStyle: "medium",
  timeStyle: "short",
});
const shortDate = new Intl.DateTimeFormat("en-NP", {
  weekday: "short",
  month: "short",
  day: "numeric",
});
const label = (value: string) => value.toLowerCase().replaceAll("_", " ");
const TASK_COLUMNS: Array<{ status: TaskStatus; title: string }> = [
  { status: "NOT_STARTED", title: "Not started" },
  { status: "IN_PROGRESS", title: "In progress" },
  { status: "BLOCKED", title: "Blocked" },
  { status: "COMPLETED", title: "Completed" },
  { status: "CANCELLED", title: "Cancelled" },
];

export function WorkWorkspace({
  initialFocus = null,
}: {
  initialFocus?: Focus;
}) {
  const user = useSession();
  const canReadMeetings = user.permissions.includes("meetings.read");
  const canReadTasks = user.permissions.includes("tasks.read");
  const canRead = canReadMeetings || canReadTasks;
  const canWriteMeetings = canReadMeetings && user.permissions.includes("meetings.write");
  const canWriteTasks = canReadTasks && user.permissions.includes("tasks.write");
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [focus, setFocus] = useState<Focus>(() =>
    initialFocus?.type === "meeting" && !canReadMeetings
      ? null
      : initialFocus?.type === "task" && !canReadTasks
        ? null
        : initialFocus,
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [taskView, setTaskView] = useState<"register" | "board">("register");
  const [taskPage, setTaskPage] = useState(1);
  const [priority, setPriority] = useState<TaskPriority | "">("");
  const [mineOnly, setMineOnly] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [composer, setComposer] = useState<"meeting" | "task" | null>(null);
  const [mobileView, setMobileView] = useState<"meetings" | "tasks">(
    canReadMeetings ? "meetings" : "tasks",
  );
  const live = useWorkspaceLive(canRead);
  const dateQuery = selectedDate ? dayQuery(selectedDate) : "";
  const meetings = useQuery({
    queryKey: ["work", "meetings", deferredSearch, selectedDate],
    queryFn: () =>
      apiFetch<Page<MeetingSummary>>(
        `/work/meetings?limit=50${dateQuery}${deferredSearch ? `&search=${encodeURIComponent(deferredSearch)}` : ""}`,
      ),
    enabled: canReadMeetings,
  });
  const tasks = useQuery({
    queryKey: [
      "work",
      "tasks",
      deferredSearch,
      selectedDate,
      taskPage,
      priority,
      mineOnly,
      overdueOnly,
    ],
    queryFn: () =>
      apiFetch<Page<WorkTaskSummary>>(
        `/work/tasks?page=${taskPage}&limit=100${dateQuery}${deferredSearch ? `&search=${encodeURIComponent(deferredSearch)}` : ""}${priority ? `&priority=${priority}` : ""}${mineOnly ? "&mine=true" : ""}${overdueOnly ? "&overdue=true" : ""}`,
      ),
    enabled: canReadTasks,
  });
  const meeting = useQuery({
    queryKey: ["work", "meeting", focus?.type === "meeting" ? focus.id : null],
    queryFn: () => apiFetch<MeetingDetail>(`/work/meetings/${focus!.id}`),
    enabled: canReadMeetings && focus?.type === "meeting",
  });
  const task = useQuery({
    queryKey: ["work", "task", focus?.type === "task" ? focus.id : null],
    queryFn: () => apiFetch<WorkTaskDetail>(`/work/tasks/${focus!.id}`),
    enabled: canReadTasks && focus?.type === "task",
  });
  useEffect(() => {
    if (
      focus ||
      (canReadMeetings && meetings.isPending) ||
      (canReadTasks && tasks.isPending)
    ) return;
    if (taskView === "board") {
      const firstTask = tasks.data?.items[0];
      if (firstTask) setFocus({ type: "task", id: firstTask.id });
      return;
    }
    const firstMeeting = meetings.data?.items[0];
    const firstTask = tasks.data?.items[0];
    if (canReadMeetings && firstMeeting) setFocus({ type: "meeting", id: firstMeeting.id });
    else if (firstTask) setFocus({ type: "task", id: firstTask.id });
  }, [
    focus,
    canReadMeetings,
    canReadTasks,
    meetings.data,
    meetings.isPending,
    taskView,
    tasks.data,
    tasks.isPending,
  ]);
  if (!canRead)
    return (
      <main className="workspace-page">
        <PermissionState title="Work register unavailable">
          Your role does not include meeting and task access.
        </PermissionState>
      </main>
    );
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: ["work"] });
    setComposer(null);
  };
  const days = Array.from({ length: 6 }, (_, index) => {
    const value = new Date();
    value.setHours(0, 0, 0, 0);
    value.setDate(value.getDate() + index);
    return value;
  });
  return (
    <main className="workspace-page work-page">
      <header className="page-heading work-heading">
        <div>
          <h1>{canReadMeetings && canReadTasks ? "Meetings & Tasks" : canReadMeetings ? "Meetings" : "Tasks"}</h1>
          <p>
            {canReadMeetings && canReadTasks
              ? "Plan meetings, record decisions, and carry assigned work through completion."
              : canReadMeetings
                ? "Plan meetings, record decisions, and follow up with participants."
                : "Review assigned work, track progress, and keep tasks moving."}
          </p>
        </div>
        <div className="work-heading-actions">
          <span className={`live-coordinate live-${live}`}>
            {live === "live"
              ? "Live updates active"
              : live === "connecting"
                ? "Connecting"
                : "Updates paused — retrying"}
          </span>
          {(canWriteMeetings || canWriteTasks) && (
            <>
              {canWriteMeetings && (
                <Button onClick={() => setComposer("meeting")}>
                  <CalendarPlus /> Schedule meeting
                </Button>
              )}
              {canWriteTasks && (
                <Button variant="secondary" onClick={() => setComposer("task")}>
                  <CheckSquare /> New task
                </Button>
              )}
            </>
          )}
        </div>
      </header>
      <nav className="work-date-strip" aria-label="Filter work by date">
        <button
          className={selectedDate === null ? "active" : ""}
          onClick={() => {
            setTaskPage(1);
            setSelectedDate(null);
          }}
        >
          <span>All</span>
          <strong>Open register</strong>
        </button>
        {days.map((day, index) => {
          const key = localDateKey(day);
          return (
            <button
              key={key}
              className={selectedDate === key ? "active" : ""}
              onClick={() => {
                setTaskPage(1);
                setSelectedDate(key);
              }}
            >
              <span>
                {index === 0 ? "Today" : shortDate.format(day).split(",")[0]}
              </span>
              <strong>{shortDate.format(day).replace(/^[^,]+,\s*/, "")}</strong>
            </button>
          );
        })}
      </nav>
      {composer === "meeting" && (
        <MeetingForm
          onClose={() => setComposer(null)}
          onCreated={(record) => {
            void refresh();
            setFocus({ type: "meeting", id: record.id });
          }}
        />
      )}
      {composer === "task" && (
        <TaskForm
          onClose={() => setComposer(null)}
          onCreated={(record) => {
            void refresh();
            setFocus({ type: "task", id: record.id });
          }}
        />
      )}
      <label className="work-search">
        <Search />
        <span className="sr-only">
          {canReadMeetings && canReadTasks ? "Search meetings and tasks" : canReadMeetings ? "Search meetings" : "Search tasks"}
        </span>
        <input
          value={search}
          maxLength={120}
          placeholder={canReadMeetings && canReadTasks ? "Search meetings and tasks" : canReadMeetings ? "Search meetings" : "Search tasks"}
          onChange={(event) => {
            setTaskPage(1);
            setSearch(event.target.value);
          }}
        />
      </label>
      {canReadTasks && <div className="work-task-tools">
        <div className="work-task-filters" aria-label="Filter tasks">
          <label>
            <span>Priority</span>
            <select
              aria-label="Filter tasks by priority"
              value={priority}
              onChange={(event) => {
                setTaskPage(1);
                setPriority(event.target.value as TaskPriority | "");
              }}
            >
              <option value="">All priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="HIGH">High</option>
              <option value="NORMAL">Normal</option>
              <option value="LOW">Low</option>
            </select>
          </label>
          <label className="work-task-check">
            <input
              type="checkbox"
              checked={mineOnly}
              onChange={(event) => {
                setTaskPage(1);
                setMineOnly(event.target.checked);
              }}
            />
            <span>Assigned to me</span>
          </label>
          <label className="work-task-check">
            <input
              type="checkbox"
              checked={overdueOnly}
              onChange={(event) => {
                setTaskPage(1);
                setOverdueOnly(event.target.checked);
              }}
            />
            <span>Overdue</span>
          </label>
        </div>
        <div
          className="work-task-view-toggle"
          role="group"
          aria-label="Task view"
        >
          <button
            type="button"
            aria-pressed={taskView === "register"}
            className={taskView === "register" ? "active" : ""}
            onClick={() => setTaskView("register")}
          >
            <ListChecks />
            List
          </button>
          <button
            type="button"
            aria-pressed={taskView === "board"}
            className={taskView === "board" ? "active" : ""}
            onClick={() => {
              setTaskView("board");
              const firstTask = tasks.data?.items[0];
              setFocus(firstTask ? { type: "task", id: firstTask.id } : null);
            }}
          >
            <Columns3 />
            Board
          </button>
        </div>
      </div>}
      {canReadMeetings && canReadTasks && <nav className="work-mobile-index" aria-label="Work registers">
        <button
          className={mobileView === "meetings" ? "active" : ""}
          onClick={() => setMobileView("meetings")}
        >
          <CalendarPlus />
          Meetings
        </button>
        <button
          className={mobileView === "tasks" ? "active" : ""}
          onClick={() => setMobileView("tasks")}
        >
          <ListChecks />
          Tasks
        </button>
      </nav>}
      <QueryGate
        queries={[
          ...(canReadMeetings ? [meetings] : []),
          ...(canReadTasks ? [tasks] : []),
        ]}
        label="Work records"
      >
        {canReadTasks && taskView === "board" ? (
          <TaskBoard
            tasks={tasks.data?.items ?? []}
            focusId={focus?.type === "task" ? focus.id : null}
            onSelect={(id) => setFocus({ type: "task", id })}
          />
        ) : (
          <section className={`twin-registers ${canReadMeetings !== canReadTasks ? "single-register" : ""}`}>
            {canReadMeetings && (
            <WorkRegister
              title="Meetings"
              count={meetings.data?.total ?? 0}
              className={canReadTasks && mobileView !== "meetings" ? "" : "mobile-active"}
            >
              {meetings.data?.items.length ? (
                meetings.data.items.map((item) => (
                  <button
                    key={item.id}
                    className={
                      focus?.type === "meeting" && focus.id === item.id
                        ? "active"
                        : ""
                    }
                    onClick={() => setFocus({ type: "meeting", id: item.id })}
                  >
                    <time>{dateTime.format(new Date(item.startsAt))}</time>
                    <strong>{item.title}</strong>
                    <span>
                      {item.organizer.fullName} · {item.participants.length}{" "}
                      people
                    </span>
                    <small>
                      {item.participants.find(
                        ({ userId }) => userId === user.id,
                      )?.rsvp
                        ? label(
                            item.participants.find(
                              ({ userId }) => userId === user.id,
                            )!.rsvp,
                          )
                        : label(item.status)}
                    </small>
                  </button>
                ))
              ) : (
                <EmptyState title="No meetings">
                  Scheduled meetings involving you will appear here.
                </EmptyState>
              )}
            </WorkRegister>
            )}
            {canReadTasks && (
            <WorkRegister
              title="Tasks"
              count={tasks.data?.total ?? 0}
              className={canReadMeetings && mobileView !== "tasks" ? "" : "mobile-active"}
            >
              {tasks.data?.items.length ? (
                tasks.data.items.map((item) => (
                  <button
                    key={item.id}
                    className={
                      focus?.type === "task" && focus.id === item.id
                        ? "active"
                        : ""
                    }
                    onClick={() => setFocus({ type: "task", id: item.id })}
                  >
                    <time>
                      {item.dueAt
                        ? `Due ${dateTime.format(new Date(item.dueAt))}`
                        : "No due date"}
                    </time>
                    <strong>{item.title}</strong>
                    <span>
                      {item.assignees
                        .map(({ user }) => user.fullName)
                        .join(", ") || "Unassigned"}
                    </span>
                    <small>
                      {label(item.priority)} · {label(item.status)}
                    </small>
                  </button>
                ))
              ) : (
                <EmptyState title="No tasks">
                  Assigned and created tasks will appear here.
                </EmptyState>
              )}
            </WorkRegister>
            )}
          </section>
        )}
      </QueryGate>
      {canReadTasks && <TaskPagination
        page={tasks.data?.page ?? taskPage}
        limit={tasks.data?.limit ?? 100}
        total={tasks.data?.total ?? 0}
        onPageChange={setTaskPage}
      />}
      <QueryGate
        queries={
          focus?.type === "meeting"
            ? [meeting]
            : focus?.type === "task"
              ? [task]
              : []
        }
        label="Selected record"
      >
        {meeting.data && focus?.type === "meeting" ? (
          <MeetingRecord
            meeting={meeting.data}
            user={user}
            onTask={(id) => setFocus({ type: "task", id })}
          />
        ) : task.data && focus?.type === "task" ? (
          <TaskRecord
            task={task.data}
            user={user}
            onMeeting={(id) => setFocus({ type: "meeting", id })}
          />
        ) : !focus ? (
          <EmptyState title="No work record selected">
            Choose a meeting or task to open its full record.
          </EmptyState>
        ) : null}
      </QueryGate>
    </main>
  );
}

function TaskBoard({
  tasks,
  focusId,
  onSelect,
}: {
  tasks: WorkTaskSummary[];
  focusId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="task-board" aria-label="Tasks by status">
      <header className="task-board-heading">
        <h2>Task board</h2>
        <span>Showing {tasks.length} tasks</span>
      </header>
      <div className="task-board-columns">
        {TASK_COLUMNS.map((column) => {
          const columnTasks = tasks.filter(
            (task) => task.status === column.status,
          );
          return (
            <section
              className="task-board-column"
              key={column.status}
              aria-label={`${column.title}: ${columnTasks.length} tasks`}
            >
              <header>
                <h3>{column.title}</h3>
                <span>{columnTasks.length}</span>
              </header>
              <div className="task-board-cards">
                {columnTasks.length ? (
                  columnTasks.map((task) => (
                    <button
                      className={
                        focusId === task.id
                          ? "task-board-card active"
                          : "task-board-card"
                      }
                      key={task.id}
                      type="button"
                      onClick={() => onSelect(task.id)}
                    >
                      <small>{label(task.priority)} priority</small>
                      <strong>{task.title}</strong>
                      <span>
                        {task.assignees
                          .map(({ user }) => user.fullName)
                          .join(", ") || "Unassigned"}
                      </span>
                      <time>
                        {task.dueAt
                          ? `Due ${dateTime.format(new Date(task.dueAt))}`
                          : "No due date"}
                      </time>
                    </button>
                  ))
                ) : (
                  <p className="task-board-empty">No tasks in this status.</p>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}

function TaskPagination({
  page,
  limit,
  total,
  onPageChange,
}: {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const pageCount = Math.ceil(total / limit);
  if (pageCount <= 1) return null;
  return (
    <nav className="task-pagination" aria-label="Task pages">
      <span>
        Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of{" "}
        {total} tasks
      </span>
      <div>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        <span>
          Page {page} of {pageCount}
        </span>
        <button
          type="button"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}

function WorkRegister({
  title,
  count,
  className,
  children,
}: {
  title: string;
  count: number;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`work-register ${className}`}>
      <header>
        <h2>{title}</h2>
        <span>{count} records</span>
      </header>
      <div>{children}</div>
    </section>
  );
}

function localDateKey(value: Date) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 10);
}

function dayQuery(value: string) {
  const from = new Date(`${value}T00:00:00`);
  const to = new Date(`${value}T23:59:59.999`);
  return `&from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`;
}
