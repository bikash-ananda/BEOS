"use client";

import { AlertTriangle, CalendarDays, ClipboardCheck, History, Pencil, Plus, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button, EmptyState, QueryGate } from "@/components/ui";
import { apiFetch, jsonBody } from "@/lib/api";
import type { ProjectDailyReport, ProjectStatus } from "@/lib/types";

export function ProjectDailyReports({
  projectId,
  projectStatus,
  userId,
  canWrite,
  canManage,
}: {
  projectId: string;
  projectStatus: ProjectStatus;
  userId: string;
  canWrite: boolean;
  canManage: boolean;
}) {
  const client = useQueryClient();
  const [composing, setComposing] = useState(false);
  const [editing, setEditing] = useState<ProjectDailyReport | null>(null);
  const closed = projectStatus === "COMPLETED" || projectStatus === "CANCELLED";
  const query = useQuery({
    queryKey: ["projects", projectId, "daily-reports"],
    queryFn: () => apiFetch<ProjectDailyReport[]>(`/projects/${projectId}/daily-reports`),
  });
  const refresh = () => client.invalidateQueries({ queryKey: ["projects", projectId, "daily-reports"] });
  const create = useMutation({
    mutationFn: (value: Record<string, unknown>) => apiFetch<ProjectDailyReport>(`/projects/${projectId}/daily-reports`, { method: "POST", ...jsonBody(value) }),
    onSuccess: async () => { toast.success("Daily site update saved"); setComposing(false); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const update = useMutation({
    mutationFn: ({ id, value }: { id: string; value: Record<string, unknown> }) => apiFetch<ProjectDailyReport>(`/projects/${projectId}/daily-reports/${id}`, { method: "PATCH", ...jsonBody(value) }),
    onSuccess: async () => { toast.success("Daily update revised"); setEditing(null); await refresh(); },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <section className="project-daily-reports" aria-labelledby="daily-reports-heading">
      <header className="project-daily-heading">
        <div>
          <p className="rail-label">Site journal</p>
          <h2 id="daily-reports-heading">Daily performance updates</h2>
          <p>Track completed work, progress, crew, materials, safety, and the next shift until handover.</p>
        </div>
        {canWrite && !closed && !composing && !editing && (
          <Button onClick={() => setComposing(true)}><Plus /> Add daily update</Button>
        )}
      </header>

      {closed && <p className="project-journal-closed">This project is {projectStatus.toLowerCase()}; its daily journal is read-only.</p>}
      {composing && (
        <DailyReportForm
          pending={create.isPending}
          onCancel={() => setComposing(false)}
          onSave={(value) => create.mutate(value)}
        />
      )}
      {editing && (
        <DailyReportForm
          report={editing}
          pending={update.isPending}
          onCancel={() => setEditing(null)}
          onSave={(value) => update.mutate({ id: editing.id, value })}
        />
      )}

      <QueryGate queries={[query]} label="Daily site journal">
        {query.data?.length ? (
          <ol className="project-daily-list">
            {query.data.map((report) => (
              <li key={report.id}>
                <article className="project-daily-card">
                  <div className="project-daily-card-top">
                    <span className="project-daily-date"><CalendarDays /> {formatReportDate(report.reportDate)}</span>
                    <span className="project-daily-progress">Reported {report.reportedProgress ?? report.progressPercent}%</span>
                    {report.calculatedProgress !== undefined && (
                      <span className="project-daily-calculated">Calculated {report.calculatedProgress}%</span>
                    )}
                    {canWrite && !closed && (report.createdById === userId || canManage) && !editing && (
                      <Button variant="quiet" type="button" onClick={() => setEditing(report)}><Pencil /> Edit update</Button>
                    )}
                  </div>
                  <div className="project-daily-progress-pair">
                    <div>
                      <span>Reported</span>
                      <div className="project-daily-meter" role="progressbar" aria-label={`Reported progress ${report.progressPercent}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={report.progressPercent}><span style={{ width: `${report.progressPercent}%` }} /></div>
                    </div>
                    {report.calculatedProgress !== undefined && (
                      <div>
                        <span>Task and milestone evidence · {report.progressBasis}</span>
                        <div className="project-daily-meter project-daily-meter-calculated" role="progressbar" aria-label={`Calculated progress ${report.calculatedProgress}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={report.calculatedProgress}><span style={{ width: `${report.calculatedProgress}%` }} /></div>
                      </div>
                    )}
                  </div>
                  <p className="project-daily-author">{report.createdBy ? `Reported by ${report.createdBy.fullName}` : "Reported by project team"}</p>
                  <div className="project-daily-copy">
                    <div><h3>Work completed</h3><p>{report.workCompleted}</p></div>
                    <div><h3>Next shift plan</h3><p>{report.nextDayPlan || "No next shift plan recorded."}</p></div>
                  </div>
                  {report.analysisSummary && (
                    <aside className={`project-daily-analysis risk-${(report.riskLevel ?? "LOW").toLowerCase()}`}>
                      <AlertTriangle aria-hidden="true" />
                      <div>
                        <strong>{report.riskLevel === "HIGH" ? "High priority review" : report.riskLevel === "MEDIUM" ? "Manager review suggested" : "Progress analysis"}</strong>
                        <p>{report.analysisSummary}</p>
                        {!!report.riskFlags?.length && <ul>{report.riskFlags.map((flag) => <li key={flag}>{flag.replaceAll("_", " ").toLowerCase()}</li>)}</ul>}
                      </div>
                    </aside>
                  )}
                  <div className="project-daily-details">
                    {report.laborCount != null && <span>{report.laborCount} people on site</span>}
                    {report.weather && <span>{report.weather}</span>}
                    {report.materialsUsed && <div><strong>Materials</strong><p>{report.materialsUsed}</p></div>}
                    {report.blockers && <div className="journal-warning"><strong>Blockers</strong><p>{report.blockers}</p></div>}
                    {report.safetyNotes && <div><strong>Safety</strong><p>{report.safetyNotes}</p></div>}
                  </div>
                  <DailyReportHistory projectId={projectId} reportId={report.id} />
                </article>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState title="No daily site updates yet">
            {canWrite && !closed ? "Record the first shift update to create a dated project history." : "Daily updates will appear here as the project team records site progress."}
          </EmptyState>
        )}
      </QueryGate>
    </section>
  );
}


type ReportRevision = {
  before: { progressPercent?: number; workCompleted?: string; nextDayPlan?: string } | null;
  after: { progressPercent?: number; workCompleted?: string; nextDayPlan?: string } | null;
};
type ReportHistory = {
  items: Array<{
    id: string;
    action: string;
    createdAt: string;
    actor: { fullName: string } | null;
    revision: ReportRevision | null;
  }>;
};

function DailyReportHistory({ projectId, reportId }: { projectId: string; reportId: string }) {
  const [open, setOpen] = useState(false);
  const history = useQuery({
    queryKey: ["projects", projectId, "daily-reports", reportId, "history"],
    queryFn: () => apiFetch<ReportHistory>(`/projects/${projectId}/daily-reports/${reportId}/history`),
    enabled: open,
  });
  return (
    <details className="project-daily-history" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary><History aria-hidden="true" /> Revision history</summary>
      {open && history.isPending && <p>Loading revision history…</p>}
      {open && history.isError && <p role="alert">Revision history could not be loaded.</p>}
      {open && history.data?.items.length === 0 && <p>No revisions recorded.</p>}
      {open && history.data?.items.map((event) => (
        <article key={event.id}>
          <time dateTime={event.createdAt}>{new Intl.DateTimeFormat("en-NP", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.createdAt))}</time>
          <strong>{event.action.endsWith("created") ? "Created" : "Revised"} by {event.actor?.fullName ?? "project team"}</strong>
          {event.revision?.before && event.revision.after && (
            <p>Reported progress: {event.revision.before.progressPercent}% → {event.revision.after.progressPercent}%</p>
          )}
        </article>
      ))}
    </details>
  );
}

function DailyReportForm({
  report,
  pending,
  onCancel,
  onSave,
}: {
  report?: ProjectDailyReport;
  pending: boolean;
  onCancel: () => void;
  onSave: (value: Record<string, unknown>) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSave({
      ...(!report && { reportDate: form.get("reportDate") }),
      progressPercent: Number(form.get("progressPercent")),
      workCompleted: String(form.get("workCompleted") ?? "").trim(),
      nextDayPlan: String(form.get("nextDayPlan") ?? "").trim(),
      laborCount: form.get("laborCount") === "" ? null : Number(form.get("laborCount")),
      materialsUsed: String(form.get("materialsUsed") ?? "").trim() || null,
      blockers: String(form.get("blockers") ?? "").trim() || null,
      safetyNotes: String(form.get("safetyNotes") ?? "").trim() || null,
      weather: String(form.get("weather") ?? "").trim() || null,
    });
  }
  return (
    <form className="project-daily-form" onSubmit={submit}>
      <div className="project-daily-form-heading"><ClipboardCheck /><div><h3>{report ? "Edit site update" : "New site update"}</h3><p>One report per project per date. The project journal remains available after closeout.</p></div></div>
      <div className="project-daily-form-grid">
        {!report && <label className="field"><span>Report date</span><input name="reportDate" type="date" required defaultValue={todayLocal()} /></label>}
        <label className="field"><span>Progress reported (%)</span><input name="progressPercent" type="number" min="0" max="100" required defaultValue={report?.progressPercent ?? 0} /></label>
        <label className="field"><span>People on site</span><input name="laborCount" type="number" min="0" max="10000" defaultValue={report?.laborCount ?? ""} /></label>
        <label className="field"><span>Weather / site conditions</span><input name="weather" maxLength={120} defaultValue={report?.weather ?? ""} /></label>
        <label className="field project-daily-wide"><span>Work completed</span><textarea name="workCompleted" required minLength={2} maxLength={4000} rows={3} defaultValue={report?.workCompleted ?? ""} /></label>
        <label className="field project-daily-wide"><span>Plan for next shift</span><textarea name="nextDayPlan" maxLength={4000} rows={3} defaultValue={report?.nextDayPlan ?? ""} /></label>
        <label className="field"><span>Materials used / received</span><textarea name="materialsUsed" maxLength={2000} rows={2} defaultValue={report?.materialsUsed ?? ""} /></label>
        <label className="field"><span>Blockers / delays</span><textarea name="blockers" maxLength={2000} rows={2} defaultValue={report?.blockers ?? ""} /></label>
        <label className="field project-daily-wide"><span>Safety and quality notes</span><textarea name="safetyNotes" maxLength={2000} rows={2} defaultValue={report?.safetyNotes ?? ""} /></label>
      </div>
      <div className="project-inline-actions"><Button type="button" variant="quiet" onClick={onCancel}>Cancel</Button><Button disabled={pending}>{pending ? "Saving…" : <><Save /> Save update</>}</Button></div>
    </form>
  );
}

function formatReportDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-NP", { dateStyle: "medium" }).format(date);
}

function todayLocal() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}
