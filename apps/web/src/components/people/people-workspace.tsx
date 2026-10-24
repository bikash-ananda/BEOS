"use client";

import { BriefcaseBusiness, CalendarCheck2, ClipboardList, Plus, UsersRound } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSession } from "@/components/session-boundary";
import { Button, EmptyState } from "@/components/ui";
import { apiFetch, jsonBody, type ApiPath } from "@/lib/api";

type Tab = "overview" | "directory" | "leave";
type Branch = { id: string; name: string; code: string; isActive: boolean };
type Department = { id: string; name: string; code: string; branchId: string; isActive: boolean };
type Employee = { id: string; empNo: string; firstName: string; lastName: string; email: string; phone: string | null; joinDate: string; status: string; position: string; salary?: number; salaryType?: string; branch: { id: string; name: string; code: string }; department: { id: string; name: string; code: string } };
type LeaveRequest = { id: string; leaveType: string; startDate: string; endDate: string; days: number; reason: string | null; status: string; createdAt: string; employee: { id: string; empNo: string; firstName: string; lastName: string; position: string; branch: { id: string; name: string }; department: { id: string; name: string } } };

export function PeopleWorkspace() {
  const user = useSession();
  const client = useQueryClient();
  const canManage = user.permissions.includes("hr.manage");
  const canCompensate = user.permissions.includes("hr.compensation");
  const [tab, setTab] = useState<Tab>("overview");
  const [form, setForm] = useState<"employee" | "leave" | null>(null);
  const employees = useQuery({ queryKey: ["people", "employees"], queryFn: () => apiFetch<Employee[]>("/people/employees") });
  const leave = useQuery({ queryKey: ["people", "leave"], queryFn: () => apiFetch<LeaveRequest[]>("/people/leave") });
  const branches = useQuery({ queryKey: ["identity", "branches"], queryFn: () => apiFetch<Branch[]>("/identity/branches") });
  const departments = useQuery({ queryKey: ["identity", "departments"], queryFn: () => apiFetch<Department[]>("/identity/departments") });
  const [branchId, setBranchId] = useState(user.branch?.id ?? "");
  const [departmentId, setDepartmentId] = useState("");
  const [leaveEmployeeId, setLeaveEmployeeId] = useState("");
  const activeDepartments = departments.data?.filter((department) => department.isActive && department.branchId === branchId) ?? [];
  const availableBranches = branches.data?.filter((branch) => branch.isActive && (user.permissions.includes("branches.manage") || branch.id === user.branch?.id)) ?? [];
  const mutate = useMutation({
    mutationFn: ({ path, method, body }: { path: ApiPath; method: "POST" | "PATCH"; body: Record<string, unknown> }) => apiFetch(path, { method, ...jsonBody(body) }),
    onSuccess: async () => { toast.success("People record saved"); setForm(null); await client.invalidateQueries({ queryKey: ["people"] }); },
    onError: (error: Error) => toast.error(error.message),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (form === "employee") mutate.mutate({ path: "/people/employees", method: "POST", body: {
      empNo: data.get("empNo"), firstName: data.get("firstName"), lastName: data.get("lastName"), email: data.get("email"), phone: data.get("phone") || undefined,
      joinDate: data.get("joinDate"), status: data.get("status"), position: data.get("position"), branchId, departmentId,
      ...(canCompensate && { salary: Number(data.get("salary") || 0), salaryType: data.get("salaryType") }),
    } });
    if (form === "leave") mutate.mutate({ path: "/people/leave", method: "POST", body: { employeeId: leaveEmployeeId, leaveType: data.get("leaveType"), startDate: data.get("startDate"), endDate: data.get("endDate"), days: Number(data.get("days")), reason: data.get("reason") } });
  }

  const pendingLeave = leave.data?.filter((item) => item.status === "Pending") ?? [];

  return (
    <main className="workspace-page people-page">
      <section className="page-heading people-heading"><div><p className="rail-label">People / Human resources</p><h1>People and HR</h1><p>Maintain employee records and handle leave decisions with a clear, auditable process.</p></div>{canManage && <Button onClick={() => { setForm("employee"); setTab("directory"); }}><Plus /> Add employee</Button>}</section>
      <section className="people-summary" aria-label="HR summary"><Summary icon={UsersRound} label="Employee records" value={employees.data?.length ?? 0} hint="In your branch access scope" /><Summary icon={CalendarCheck2} label="Pending leave" value={pendingLeave.length} hint="Awaiting a decision" /><Summary icon={BriefcaseBusiness} label="Active team" value={employees.data?.filter((employee) => employee.status === "Active").length ?? 0} hint="Status marked active" /></section>
      <nav className="people-tabs" aria-label="People sections">{([{ id: "overview", label: "Overview", icon: ClipboardList }, { id: "directory", label: "Directory", icon: UsersRound }, { id: "leave", label: "Leave management", icon: CalendarCheck2 }] as const).map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? "is-active" : ""} type="button" onClick={() => { setTab(id); setForm(null); }}><Icon />{label}</button>)}</nav>
      {form && <form className="people-form" onSubmit={submit}><header><div><p className="rail-label">HR record</p><h2>{form === "employee" ? "Create employee profile" : "Submit leave request"}</h2></div><Button type="button" variant="quiet" onClick={() => setForm(null)}>Close</Button></header>
        {form === "employee" ? <div className="people-form-grid"><Field label="Employee number"><input name="empNo" required maxLength={40} placeholder="BE-001" /></Field><Field label="First name"><input name="firstName" required maxLength={80} /></Field><Field label="Last name"><input name="lastName" required maxLength={80} /></Field><Field label="Work email"><input name="email" type="email" required maxLength={254} /></Field><Field label="Phone"><input name="phone" maxLength={40} /></Field><Field label="Job title"><input name="position" required maxLength={120} /></Field><Field label="Branch"><select value={branchId} required onChange={(event) => { setBranchId(event.target.value); setDepartmentId(""); }}><option value="">Choose branch</option>{availableBranches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></Field><Field label="Department"><select value={departmentId} required onChange={(event) => setDepartmentId(event.target.value)}><option value="">Choose department</option>{activeDepartments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}</select></Field><Field label="Start date"><input name="joinDate" type="date" defaultValue={today()} required /></Field><Field label="Status"><select name="status"><option>Active</option><option>OnLeave</option><option>Terminated</option></select></Field>{canCompensate && <><Field label="Base salary (NPR)"><input name="salary" type="number" min="0" step="0.01" defaultValue="0" /></Field><Field label="Salary basis"><select name="salaryType"><option>Monthly</option><option>Hourly</option><option>Contract</option></select></Field></>}</div> : <div className="people-form-grid"><Field label="Employee"><select value={leaveEmployeeId} onChange={(event) => setLeaveEmployeeId(event.target.value)} required><option value="">Choose employee</option>{employees.data?.map((employee) => <option key={employee.id} value={employee.id}>{employee.empNo} · {employee.firstName} {employee.lastName}</option>)}</select></Field><Field label="Leave type"><select name="leaveType"><option>Annual</option><option>Sick</option><option>Personal</option><option>Unpaid</option></select></Field><Field label="Start date"><input name="startDate" type="date" required /></Field><Field label="End date"><input name="endDate" type="date" required /></Field><Field label="Number of days"><input name="days" type="number" min="1" max="366" required /></Field><Field label="Reason"><input name="reason" maxLength={1200} /></Field></div>}
        <div className="project-inline-actions"><Button type="button" variant="quiet" onClick={() => setForm(null)}>Cancel</Button><Button disabled={mutate.isPending}>{mutate.isPending ? "Saving…" : "Save record"}</Button></div>
      </form>}
      {tab === "overview" && <section className="people-overview-grid"><article className="people-card"><div><p className="rail-label">Workforce</p><h2>Directory snapshot</h2></div><p>Employee records follow the branch scope assigned to your account. Compensation is only visible to roles granted that permission.</p><Button variant="secondary" onClick={() => setTab("directory")}>Open employee directory</Button></article><article className="people-card people-highlight"><div><p className="rail-label">Time away</p><h2>{pendingLeave.length ? `${pendingLeave.length} leave request${pendingLeave.length === 1 ? "" : "s"} to review` : "Leave is up to date"}</h2></div><p>Review requests by employee, dates, and leave type. Every decision records the reviewer and status change.</p><Button variant="secondary" onClick={() => setTab("leave")}>Open leave management</Button></article></section>}
      {tab === "directory" && <section className="people-record-card"><header><div><p className="rail-label">Employee records</p><h2>Company directory</h2><p>{employees.data?.length ?? 0} employees in scope</p></div>{canManage && !form && <Button onClick={() => setForm("employee")}><Plus /> Add employee</Button>}</header>{employees.isPending ? <p>Loading employee records…</p> : employees.data?.length ? <div className="people-table-wrap"><table><thead><tr><th>Employee</th><th>Position</th><th>Branch / department</th><th>Started</th><th>Status</th>{canCompensate && <th>Salary</th>}</tr></thead><tbody>{employees.data.map((employee) => <tr key={employee.id}><td><strong>{employee.firstName} {employee.lastName}</strong><small>{employee.empNo} · {employee.email}</small></td><td>{employee.position}</td><td>{employee.branch.name}<small>{employee.department.name}</small></td><td>{formatDate(employee.joinDate)}</td><td>{canManage ? <select aria-label={`Status for ${employee.firstName} ${employee.lastName}`} value={employee.status} onChange={(event) => mutate.mutate({ path: `/people/employees/${employee.id}`, method: "PATCH", body: { status: event.target.value } })}><option>Active</option><option>OnLeave</option><option>Terminated</option></select> : <span className={`people-status people-${employee.status.toLowerCase()}`}>{employee.status}</span>}</td>{canCompensate && <td>{money(employee.salary ?? 0)} / {employee.salaryType}</td>}</tr>)}</tbody></table></div> : <EmptyState title="No employee profiles yet">HR can create records and place each employee in the correct branch and department.</EmptyState>}</section>}
      {tab === "leave" && <section className="people-record-card"><header><div><p className="rail-label">Requests and decisions</p><h2>Leave management</h2><p>{pendingLeave.length} pending requests</p></div>{canManage && !form && <Button onClick={() => setForm("leave")}><Plus /> Add request</Button>}</header>{leave.isPending ? <p>Loading leave requests…</p> : leave.data?.length ? <div className="people-table-wrap"><table><thead><tr><th>Employee</th><th>Leave</th><th>Dates</th><th>Days</th><th>Reason</th><th>Status</th><th>Decision</th></tr></thead><tbody>{leave.data.map((item) => <tr key={item.id}><td><strong>{item.employee.firstName} {item.employee.lastName}</strong><small>{item.employee.empNo} · {item.employee.department.name}</small></td><td>{item.leaveType}</td><td>{formatDate(item.startDate)} – {formatDate(item.endDate)}</td><td>{item.days}</td><td>{item.reason || "—"}</td><td><span className={`people-status people-${item.status.toLowerCase()}`}>{item.status}</span></td><td>{item.status === "Pending" && canManage ? <div className="people-actions"><Button variant="secondary" type="button" onClick={() => mutate.mutate({ path: `/people/leave/${item.id}/decision`, method: "PATCH", body: { status: "Approved" } })}>Approve</Button><Button variant="quiet" type="button" onClick={() => mutate.mutate({ path: `/people/leave/${item.id}/decision`, method: "PATCH", body: { status: "Rejected" } })}>Decline</Button></div> : "—"}</td></tr>)}</tbody></table></div> : <EmptyState title="No leave requests">Requests and decisions will appear in this register.</EmptyState>}</section>}
    </main>
  );

  function Summary({ icon: Icon, label, value, hint }: { icon: typeof UsersRound; label: string; value: number; hint: string }) { return <article className="people-summary-card"><span><Icon /></span><div><small>{label}</small><strong>{value}</strong><p>{hint}</p></div></article>; }
  function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }
}

function money(value: number) { return new Intl.NumberFormat("en-NP", { style: "currency", currency: "NPR", maximumFractionDigits: 0 }).format(value); }
function formatDate(value: string) { const date = new Date(value); return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-NP", { dateStyle: "medium" }).format(date); }
function today() { const date = new Date(); date.setMinutes(date.getMinutes() - date.getTimezoneOffset()); return date.toISOString().slice(0, 10); }
