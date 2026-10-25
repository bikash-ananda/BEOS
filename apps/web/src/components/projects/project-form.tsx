"use client";

import { useQuery } from "@tanstack/react-query";
import { ExternalLink, MapPin } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type {
  Page,
  ProjectCustomerOption,
  ProjectDetail,
  ProjectPerson,
  ProjectPriority,
  ProjectType,
} from "@/lib/types";
import { Button, QueryGate } from "../ui";

const projectTypes: Array<{ value: ProjectType; label: string }> = [
  { value: "ENGINEERING", label: "Engineering" },
  { value: "SOFTWARE", label: "Software" },
  { value: "CONSTRUCTION", label: "Construction" },
  { value: "AGRICULTURE", label: "Agriculture" },
  { value: "IOT", label: "IoT" },
  { value: "AI", label: "AI" },
  { value: "RESEARCH", label: "Research" },
  { value: "OTHER", label: "Other" },
];

const priorities: Array<{ value: ProjectPriority; label: string }> = [
  { value: "LOW", label: "Low" },
  { value: "NORMAL", label: "Normal" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
];

export function ProjectForm({
  project,
  currentUserId,
  canLinkCustomer,
  showFinancials,
  onClose,
  onSave,
  isSaving,
}: {
  project?: ProjectDetail;
  currentUserId: string;
  canLinkCustomer: boolean;
  showFinancials: boolean;
  onClose: () => void;
  onSave: (value: Record<string, unknown>) => void;
  isSaving: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(project?.name ?? "");
  const [type, setType] = useState<ProjectType>(project?.type ?? "ENGINEERING");
  const [priority, setPriority] = useState<ProjectPriority>(
    project?.priority ?? "NORMAL",
  );
  const [managerId, setManagerId] = useState(
    project ? (project.managerId ?? "") : currentUserId,
  );
  const [description, setDescription] = useState(project?.description ?? "");
  const [location, setLocation] = useState(project?.location ?? "");
  const [siteLatitude, setSiteLatitude] = useState(
    project?.siteLatitude?.toString() ?? "",
  );
  const [siteLongitude, setSiteLongitude] = useState(
    project?.siteLongitude?.toString() ?? "",
  );
  const [locationError, setLocationError] = useState("");
  const [plannedStart, setPlannedStart] = useState(
    project?.plannedStart?.slice(0, 10) ?? "",
  );
  const [plannedEnd, setPlannedEnd] = useState(
    project?.plannedEnd?.slice(0, 10) ?? "",
  );
  const [customerId, setCustomerId] = useState(project?.customerId ?? "");
  const [customerSearch, setCustomerSearch] = useState("");
  const [contractValue, setContractValue] = useState(
    project?.contractValue?.toString() ?? "",
  );
  const people = useQuery({
    queryKey: ["projects", "people", "manager-options"],
    queryFn: () => apiFetch<Page<ProjectPerson>>("/projects/people?limit=100"),
  });
  const customers = useQuery({
    queryKey: ["customers", "project-options", customerSearch],
    enabled: canLinkCustomer,
    queryFn: () =>
      apiFetch<Page<ProjectCustomerOption>>(
        `/customers?status=Active&limit=50${customerSearch ? `&search=${encodeURIComponent(customerSearch)}` : ""}`,
      ),
  });

  useEffect(() => {
    const element = dialog.current;
    if (!element?.open) element?.showModal();
    return () => {
      if (element?.open) element.close();
    };
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (Boolean(siteLatitude) !== Boolean(siteLongitude)) {
      setLocationError("Enter both coordinates to save an exact site pin.");
      return;
    }
    setLocationError("");
    onSave({
      name: name.trim(),
      type,
      priority,
      managerId,
      description: description.trim() || null,
      location: location.trim() || null,
      siteLatitude: siteLatitude ? Number(siteLatitude) : null,
      siteLongitude: siteLongitude ? Number(siteLongitude) : null,
      plannedStart: plannedStart || null,
      plannedEnd: plannedEnd || null,
      ...(canLinkCustomer && { customerId: customerId || null }),
      ...(showFinancials && {
        contractValue: contractValue === "" ? 0 : Number(contractValue),
      }),
    });
  }

  return (
    <dialog
      ref={dialog}
      className="project-dialog"
      aria-labelledby="project-form-title"
      onCancel={onClose}
    >
      <form className="project-form" onSubmit={submit}>
        <header>
          <div>
            <p className="rail-label">Mitra · Project delivery</p>
            <h2 id="project-form-title">
              {project ? "Edit project" : "Create project"}
            </h2>
          </div>
          <Button type="button" variant="quiet" onClick={onClose}>
            Close
          </Button>
        </header>
        <label className="field">
          <span>Project name</span>
          <input
            autoFocus
            required
            minLength={3}
            maxLength={200}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className="project-form-grid">
          <label className="field">
            <span>Project type</span>
            <select
              value={type}
              onChange={(event) => setType(event.target.value as ProjectType)}
            >
              {projectTypes.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Priority</span>
            <select
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as ProjectPriority)
              }
            >
              {priorities.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          <span>Project manager</span>
          <select
            value={managerId}
            required
            onChange={(event) => setManagerId(event.target.value)}
          >
            {project?.managerId &&
              !people.data?.items.some(
                ({ id }) => id === project.managerId,
              ) && (
                <option value={project.managerId}>
                  {project.manager?.fullName ?? "Current project manager"}
                </option>
              )}
            {people.data?.items.map((person) => (
              <option key={person.id} value={person.id}>
                {person.fullName} ·{" "}
                {person.department?.name ?? person.branch?.name ?? person.email}
              </option>
            ))}
          </select>
          <QueryGate queries={[people]} label="Project manager options">
            <p className="project-muted">
              Active employees in your project scope.
            </p>
          </QueryGate>
        </label>
        {canLinkCustomer ? (
          <div className="project-customer-field">
            <label className="field">
              <span>Customer</span>
              <input
                type="search"
                value={customerSearch}
                onChange={(event) => setCustomerSearch(event.target.value)}
                placeholder="Search active customers"
              />
            </label>
            <label className="field">
              <span>Linked customer</span>
              <select
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
              >
                <option value="">No customer linked</option>
                {project?.customer &&
                  !customers.data?.items.some(
                    ({ id }) => id === project.customerId,
                  ) && (
                    <option value={project.customer.id}>
                      {project.customer.name}
                    </option>
                  )}
                {customers.data?.items.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                    {customer.city ? ` · ${customer.city}` : ""}
                  </option>
                ))}
              </select>
              <QueryGate queries={[customers]} label="Customer options">
                <p className="project-muted">
                  Only active customer records can be linked.
                </p>
              </QueryGate>
            </label>
          </div>
        ) : (
          <label className="field">
            <span>Customer</span>
            <input
              value={project?.customer?.name ?? "No customer linked"}
              readOnly
            />
          </label>
        )}
        <section className="project-site-fields" aria-labelledby="project-site-heading">
          <div className="project-site-heading">
            <span className="project-site-icon"><MapPin aria-hidden="true" /></span>
            <div>
              <h3 id="project-site-heading">Project site</h3>
              <p>Add the address and coordinates to pinpoint the work location.</p>
            </div>
            {(location.trim() || (siteLatitude && siteLongitude)) && (
              <a
                className="project-map-link"
                href={googleMapsHref(location, siteLatitude, siteLongitude)}
                target="_blank"
                rel="noreferrer"
              >
                Open in Google Maps <ExternalLink aria-hidden="true" />
              </a>
            )}
          </div>
          <label className="field">
            <span>Location / site address</span>
            <input
              maxLength={300}
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder="Site name, ward, municipality"
            />
          </label>
          <div className="project-form-grid">
            <label className="field">
              <span>Latitude</span>
              <input type="number" min="-90" max="90" step="any" value={siteLatitude} onChange={(event) => setSiteLatitude(event.target.value)} placeholder="e.g. 28.2096" />
            </label>
            <label className="field">
              <span>Longitude</span>
              <input type="number" min="-180" max="180" step="any" value={siteLongitude} onChange={(event) => setSiteLongitude(event.target.value)} placeholder="e.g. 83.9856" />
            </label>
          </div>
          <p className="project-site-help">In Google Maps, right-click the exact site and copy its coordinates.</p>
          {locationError && <p className="project-site-error" role="alert">{locationError}</p>}
        </section>
        <label className="field">
          <span>Description</span>
          <textarea
            rows={3}
            maxLength={4000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <div className="project-form-grid">
          <label className="field">
            <span>Planned start</span>
            <input
              type="date"
              value={plannedStart}
              onChange={(event) => setPlannedStart(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Planned end</span>
            <input
              type="date"
              value={plannedEnd}
              onChange={(event) => setPlannedEnd(event.target.value)}
            />
          </label>
          {showFinancials && (
            <label className="field">
              <span>Contract value (NPR)</span>
              <input
                type="number"
                min="0"
                max="999999999999"
                step="0.01"
                value={contractValue}
                onChange={(event) => setContractValue(event.target.value)}
              />
            </label>
          )}
        </div>
        <footer>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!name.trim() || !managerId || isSaving}>
            {isSaving ? "Saving…" : project ? "Save changes" : "Create project"}
          </Button>
        </footer>
      </form>
    </dialog>
  );
}

function googleMapsHref(location: string, latitude: string, longitude: string) {
  const query = latitude && longitude ? `${latitude},${longitude}` : location;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}
