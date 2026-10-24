"use client";

import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  ImagePlus,
  PanelsTopLeft,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetch, jsonBody } from "@/lib/api";
import type { WebsiteContentData, WebsiteLandingContent, WebsiteProject, WebsiteTeamMember } from "@/lib/public-content";
import { DEFAULT_PROJECTS } from "@/components/mitra/ProjectSection";
import { DEFAULT_TEAM_MEMBERS } from "@/components/mitra/TeamSection";
import { Button, EmptyState, QueryGate } from "../ui";
import { WebsiteLandingEditor } from "./website-landing-editor";

type StudioTab = "landing" | "projects" | "team";
type Editor =
  | { kind: "project"; value: WebsiteProject }
  | { kind: "team"; value: WebsiteTeamMember };
type MediaUpload = { imageUrl: string; originalName: string };

const contentPath = "/website/manage/content";
const mediaPath = "/website/manage/media";
function defaultContent(): WebsiteContentData {
  return {
    initialized: false,
    projects: DEFAULT_PROJECTS.map((project) => ({ ...project, images: [], published: true })),
    teamMembers: DEFAULT_TEAM_MEMBERS.map((member) => ({ ...member, published: true })),
    landing: {},
  };
}

function newProject(): WebsiteProject {
  return {
    id: crypto.randomUUID(),
    title: "",
    category: "Engineering",
    description: "",
    technologies: [],
    status: "Running",
    images: [],
    published: false,
  };
}

function newMember(): WebsiteTeamMember {
  return {
    id: crypto.randomUUID(),
    name: "",
    position: "",
    department: "",
    specialization: "",
    description: "",
    published: false,
  };
}

export function WebsiteContentPanel() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<StudioTab>("projects");
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const query = useQuery({
    queryKey: ["website-content", "manage"],
    queryFn: () => apiFetch<WebsiteContentData>(contentPath),
  });
  const content = query.data?.initialized ? query.data : defaultContent();
  const saving = useMutation({
    mutationFn: (next: Pick<WebsiteContentData, "teamMembers" | "projects" | "landing">) =>
      apiFetch<WebsiteContentData>(contentPath, { method: "PUT", ...jsonBody(next) }),
    onSuccess: async (next) => {
      queryClient.setQueryData(["website-content", "manage"], next);
      setEditor(null);
      toast.success("Website content saved");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const filteredProjects = useMemo(() => {
    const value = search.trim().toLowerCase();
    return content.projects
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => status === "All" || item.status === status)
      .filter(({ item }) => !value || `${item.title} ${item.category} ${item.technologies.join(" ")}`.toLowerCase().includes(value));
  }, [content.projects, search, status]);
  const filteredMembers = useMemo(() => {
    const value = search.trim().toLowerCase();
    return content.teamMembers
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !value || `${item.name} ${item.position} ${item.department}`.toLowerCase().includes(value));
  }, [content.teamMembers, search]);

  function persist(next: WebsiteContentData) {
    saving.mutate({ teamMembers: next.teamMembers, projects: next.projects, landing: next.landing });
  }

  function saveItem(value: Editor["value"], kind: Editor["kind"]) {
    if (kind === "project") {
      const item = value as WebsiteProject;
      const exists = content.projects.some(({ id }) => id === item.id);
      const projects = exists
        ? content.projects.map((project) => project.id === item.id ? item : project)
        : [...content.projects, item];
      persist({ ...content, projects });
    } else {
      const item = value as WebsiteTeamMember;
      const exists = content.teamMembers.some(({ id }) => id === item.id);
      const teamMembers = exists
        ? content.teamMembers.map((member) => member.id === item.id ? item : member)
        : [...content.teamMembers, item];
      persist({ ...content, teamMembers });
    }
  }

  function removeItem(kind: StudioTab, id: string) {
    if (!window.confirm(`Remove this ${kind === "projects" ? "project" : "team profile"} from the website?`)) return false;
    persist(kind === "projects"
      ? { ...content, projects: content.projects.filter((item) => item.id !== id) }
      : { ...content, teamMembers: content.teamMembers.filter((item) => item.id !== id) });
    return true;
  }

  function moveItem(kind: StudioTab, index: number, offset: -1 | 1) {
    const source = kind === "projects" ? content.projects : content.teamMembers;
    const nextIndex = index + offset;
    if (nextIndex < 0 || nextIndex >= source.length) return;
    const ordered = [...source];
    [ordered[index], ordered[nextIndex]] = [ordered[nextIndex], ordered[index]];
    persist(kind === "projects" ? { ...content, projects: ordered as WebsiteProject[] } : { ...content, teamMembers: ordered as WebsiteTeamMember[] });
  }

  function togglePublished(kind: StudioTab, id: string) {
    persist(kind === "projects"
      ? { ...content, projects: content.projects.map((item) => item.id === id ? { ...item, published: !item.published } : item) }
      : { ...content, teamMembers: content.teamMembers.map((item) => item.id === id ? { ...item, published: !item.published } : item) });
  }

  return (
    <section className="website-studio">
      <header className="website-studio-hero">
        <div className="website-studio-icon"><Sparkles aria-hidden="true" /></div>
        <div>
          <p className="rail-label">Public website / Content studio</p>
          <h2>Make the story visible.</h2>
          <p>Publish polished project stories and team profiles with your own photos, galleries, and destination links.</p>
        </div>
        <a className="website-studio-preview" href="/" target="_blank" rel="noreferrer">
          Preview website <ExternalLink size={15} />
        </a>
      </header>

      <div className="website-studio-toolbar">
        <div className="website-studio-tabs" role="tablist" aria-label="Website content type">
          <button type="button" role="tab" aria-selected={tab === "landing"} onClick={() => { setTab("landing"); setStatus("All"); }}>
            <PanelsTopLeft size={17} /> Homepage
          </button>
          <button type="button" role="tab" aria-selected={tab === "projects"} onClick={() => { setTab("projects"); setStatus("All"); }}>
            <ImagePlus size={17} /> Projects <span>{content.projects.length}</span>
          </button>
          <button type="button" role="tab" aria-selected={tab === "team"} onClick={() => { setTab("team"); setStatus("All"); }}>
            <Users size={17} /> Team <span>{content.teamMembers.length}</span>
          </button>
        </div>
        {tab !== "landing" && <Button onClick={() => setEditor(tab === "projects" ? { kind: "project", value: newProject() } : { kind: "team", value: newMember() })}>
          <Plus /> Add {tab === "projects" ? "project" : "team member"}
        </Button>}
      </div>

      {tab !== "landing" && <div className="website-studio-filters">
        <label className="website-studio-search">
          <span className="sr-only">Search website content</span>
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={tab === "projects" ? "Search projects, categories, or technologies" : "Search names, roles, or departments"} />
        </label>
        {tab === "projects" && (
          <label className="website-status-filter">
            <span className="sr-only">Filter projects by status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="All">All statuses</option>
              <option value="Running">In progress</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Completed">Finished</option>
            </select>
          </label>
        )}
      </div>}

      <QueryGate queries={[query]} label="Website content">
        {tab === "landing" ? (
          <WebsiteLandingEditor
            key={JSON.stringify(content.landing)}
            initial={content.landing}
            saving={saving.isPending}
            onSave={(landing: WebsiteLandingContent) => persist({ ...content, landing })}
          />
        ) : tab === "projects" ? (
          filteredProjects.length ? (
            <div className="website-studio-grid">
              {filteredProjects.map(({ item, index }) => (
                <article className="website-studio-card" key={item.id}>
                  <div className="website-studio-card-image">
                    {item.images?.[0] || item.image ? <Image src={item.images?.[0] ?? item.image!} alt="" fill unoptimized sizes="(max-width: 700px) 100vw, 40vw" style={{ objectPosition: item.imagePosition ?? "50% 50%" }} /> : <div className="website-studio-image-placeholder"><ImagePlus /></div>}
                    <span className={`website-status-pill status-${item.status.toLowerCase()}`}>{item.status === "Completed" ? "Finished" : item.status === "Running" ? "In progress" : "Upcoming"}</span>
                  </div>
                  <div className="website-studio-card-copy">
                    <p>{item.category}</p>
                    <h3>{item.title}</h3>
                    <small>{item.images?.length ?? (item.image ? 1 : 0)} photos · {item.technologies.length} tags{item.linkUrl ? " · Link added" : ""}</small>
                    <div className="website-studio-card-actions">
                      <Button variant="secondary" onClick={() => setEditor({ kind: "project", value: item })}><Pencil /> Edit</Button>
                      <button type="button" className={`website-publish-toggle ${item.published ? "is-published" : ""}`} onClick={() => togglePublished("projects", item.id)} aria-pressed={Boolean(item.published)}>{item.published ? "Published" : "Draft"}</button>
                      <div className="website-order-actions">
                        <button type="button" onClick={() => moveItem("projects", index, -1)} disabled={index === 0} aria-label={`Move ${item.title} up`}><ArrowUp size={16} /></button>
                        <button type="button" onClick={() => moveItem("projects", index, 1)} disabled={index === content.projects.length - 1} aria-label={`Move ${item.title} down`}><ArrowDown size={16} /></button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : <EmptyState title="No projects match this view">Add a project or clear the filters to continue.</EmptyState>
        ) : (
          filteredMembers.length ? (
            <div className="website-studio-grid website-studio-grid-team">
              {filteredMembers.map(({ item, index }) => (
                <article className="website-studio-card website-studio-team-card" key={item.id}>
                  <div className="website-studio-team-avatar">
                    {item.image ? <Image src={item.image} alt="" fill unoptimized sizes="96px" style={{ objectPosition: item.imagePosition ?? "50% 50%" }} /> : <span>{item.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "M"}</span>}
                  </div>
                  <div className="website-studio-card-copy">
                    <p>{item.department}</p>
                    <h3>{item.name}</h3>
                    <small>{item.position}</small>
                    <div className="website-studio-card-actions">
                      <Button variant="secondary" onClick={() => setEditor({ kind: "team", value: item })}><Pencil /> Edit</Button>
                      <button type="button" className={`website-publish-toggle ${item.published ? "is-published" : ""}`} onClick={() => togglePublished("team", item.id)} aria-pressed={Boolean(item.published)}>{item.published ? "Published" : "Draft"}</button>
                      <div className="website-order-actions">
                        <button type="button" onClick={() => moveItem("team", index, -1)} disabled={index === 0} aria-label={`Move ${item.name} up`}><ArrowUp size={16} /></button>
                        <button type="button" onClick={() => moveItem("team", index, 1)} disabled={index === content.teamMembers.length - 1} aria-label={`Move ${item.name} down`}><ArrowDown size={16} /></button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : <EmptyState title="No team members match this search">Add a team profile or clear your search.</EmptyState>
        )}
      </QueryGate>

      {editor && (
        <WebsiteContentEditor
          key={`${editor.kind}-${editor.value.id}`}
          editor={editor}
          saving={saving.isPending}
          onClose={() => setEditor(null)}
          onSave={(value) => saveItem(value, editor.kind)}
          onDelete={() => { if (removeItem(editor.kind === "project" ? "projects" : "team", editor.value.id)) setEditor(null); }}
        />
      )}
    </section>
  );
}

function WebsiteContentEditor({
  editor,
  saving,
  onClose,
  onSave,
  onDelete,
}: {
  editor: Editor;
  saving: boolean;
  onClose: () => void;
  onSave: (value: Editor["value"]) => void;
  onDelete: () => void;
}) {
  const [project, setProject] = useState<WebsiteProject>(editor.kind === "project" ? editor.value : newProject());
  const [member, setMember] = useState<WebsiteTeamMember>(editor.kind === "team" ? editor.value : newMember());
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const isExisting = editor.kind === "project" ? editor.value.title.length > 0 : editor.value.name.length > 0;
  const titleId = "website-content-editor-title";

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape" && !saving && !uploading) onClose(); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose, saving, uploading]);

  async function uploadImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    const limit = editor.kind === "project" ? 8 : 1;
    if (files.length > limit) {
      setUploadError(`Choose up to ${limit} ${limit === 1 ? "image" : "images"} at a time.`);
      return;
    }
    setUploadError("");
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of files) {
        if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) {
          throw new Error("Use PNG, JPEG, or WebP images under 10 MB each.");
        }
        const form = new FormData();
        form.append("file", file);
        const result = await apiFetch<MediaUpload>(mediaPath, { method: "POST", body: form });
        uploaded.push(result.imageUrl);
      }
      if (editor.kind === "project") {
        setProject((value) => {
          const images = [...(value.images ?? (value.image ? [value.image] : [])), ...uploaded].slice(0, 8);
          return { ...value, image: images[0], images };
        });
      } else {
        setMember((value) => ({ ...value, image: uploaded[0] }));
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not upload this image.";
      setUploadError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editor.kind === "project") {
      const tags = project.technologies.map((item) => item.trim()).filter(Boolean).slice(0, 12);
      const linkUrl = project.linkUrl?.trim();
      onSave({ ...project, technologies: tags, image: project.images?.[0] ?? project.image, linkUrl: linkUrl || undefined });
    } else {
      onSave(member);
    }
  }

  return (
    <div className="website-editor-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving && !uploading) onClose(); }}>
      <section className="website-editor" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <header className="website-editor-header">
          <div>
            <p className="rail-label">Website studio / {editor.kind === "project" ? "Project story" : "Team profile"}</p>
            <h2 id={titleId}>{isExisting ? `Edit ${editor.kind === "project" ? "project" : "team member"}` : `Add ${editor.kind === "project" ? "project" : "team member"}`}</h2>
          </div>
          <button type="button" className="website-editor-close" onClick={onClose} aria-label="Close editor" disabled={saving || uploading}><X /></button>
        </header>
        <form className="website-editor-form" onSubmit={submit}>
          {editor.kind === "project" ? (
            <>
              <div className="website-editor-fields">
                <label><span>Project title</span><input required maxLength={160} value={project.title} onChange={(event) => setProject({ ...project, title: event.target.value })} placeholder="Solar irrigation pilot" /></label>
                <label><span>Category</span><input required maxLength={180} value={project.category} onChange={(event) => setProject({ ...project, category: event.target.value })} placeholder="Engineering · Agriculture" /></label>
                <label><span>Project stage</span><select value={project.status} onChange={(event) => setProject({ ...project, status: event.target.value as WebsiteProject["status"] })}><option value="Running">In progress</option><option value="Upcoming">Upcoming</option><option value="Completed">Finished</option></select></label>
                <label><span>Project link <small>Optional</small></span><input type="url" maxLength={500} value={project.linkUrl ?? ""} onChange={(event) => setProject({ ...project, linkUrl: event.target.value })} placeholder="https://example.com/project" /></label>
                <label className="website-editor-wide"><span>Project summary</span><textarea required rows={4} maxLength={1600} value={project.description} onChange={(event) => setProject({ ...project, description: event.target.value })} placeholder="Explain the challenge, what the team built, and the value delivered." /></label>
                <label className="website-editor-wide"><span>Technologies <small>Separate with commas</small></span><input value={project.technologies.join(", ")} onChange={(event) => setProject({ ...project, technologies: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} placeholder="IoT, Automation, Renewable energy" /></label>
              </div>
              <ImagePicker images={project.images?.length ? project.images : project.image ? [project.image] : []} multiple onUpload={uploadImages} uploading={uploading} error={uploadError} onRemove={(url) => setProject((value) => { const images = (value.images ?? []).filter((item) => item !== url); return { ...value, image: images[0], images }; })} />
              <ImageFocusControl value={project.imagePosition ?? "50% 50%"} onChange={(imagePosition) => setProject((value) => ({ ...value, imagePosition }))} />
            </>
          ) : (
            <>
              <div className="website-editor-fields">
                <label><span>Full name</span><input required maxLength={120} value={member.name} onChange={(event) => setMember({ ...member, name: event.target.value })} placeholder="Er. Example Name" /></label>
                <label><span>Role / title</span><input required maxLength={120} value={member.position} onChange={(event) => setMember({ ...member, position: event.target.value })} placeholder="Electrical Engineer" /></label>
                <label><span>Department</span><input required maxLength={120} value={member.department} onChange={(event) => setMember({ ...member, department: event.target.value })} placeholder="Electrical Engineering" /></label>
                <label><span>Specialization</span><input required maxLength={240} value={member.specialization} onChange={(event) => setMember({ ...member, specialization: event.target.value })} placeholder="Power systems · Control" /></label>
                <label className="website-editor-wide"><span>Profile description</span><textarea required rows={4} maxLength={1200} value={member.description} onChange={(event) => setMember({ ...member, description: event.target.value })} placeholder="A concise introduction to this person’s experience and contribution." /></label>
              </div>
              <ImagePicker images={member.image ? [member.image] : []} onUpload={uploadImages} uploading={uploading} error={uploadError} onRemove={() => setMember((value) => ({ ...value, image: undefined }))} />
              <ImageFocusControl value={member.imagePosition ?? "50% 50%"} onChange={(imagePosition) => setMember((value) => ({ ...value, imagePosition }))} />
            </>
          )}
          <label className="website-editor-publish"><input type="checkbox" checked={Boolean(editor.kind === "project" ? project.published : member.published)} onChange={(event) => editor.kind === "project" ? setProject({ ...project, published: event.target.checked }) : setMember({ ...member, published: event.target.checked })} /><span><strong>Publish on the public website</strong><small>Drafts stay in this studio until published.</small></span></label>
          <footer className="website-editor-footer">
            {isExisting && <Button type="button" variant="quiet" onClick={onDelete} disabled={saving || uploading}><Trash2 /> Remove</Button>}
            <div><Button type="button" variant="secondary" onClick={onClose} disabled={saving || uploading}>Cancel</Button><Button disabled={saving || uploading}>{saving ? "Saving…" : <><Save /> Save changes</>}</Button></div>
          </footer>
        </form>
      </section>
    </div>
  );
}

function ImageFocusControl({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [x = "50", y = "50"] = value.match(/\d+/g) ?? [];
  return (
    <fieldset className="website-image-focus">
      <legend>Image crop focus</legend>
      <p>Adjust which part stays visible in responsive cards. Your original high-resolution image is preserved.</p>
      <label>Horizontal <span>{x}%</span><input type="range" min="0" max="100" value={x} onChange={(event) => onChange(`${event.target.value}% ${y}%`)} /></label>
      <label>Vertical <span>{y}%</span><input type="range" min="0" max="100" value={y} onChange={(event) => onChange(`${x}% ${event.target.value}%`)} /></label>
    </fieldset>
  );
}

function ImagePicker({
  images,
  multiple = false,
  uploading,
  error,
  onUpload,
  onRemove,
}: {
  images: string[];
  multiple?: boolean;
  uploading: boolean;
  error: string;
  onUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (url: string) => void;
}) {
  return (
    <div className="website-image-picker">
      <div className="website-image-picker-heading"><div><strong>{multiple ? "Project gallery" : "Profile photo"}</strong><small>{multiple ? "Add up to 8 landscape images. Use originals around 1600 × 1000 px or larger." : "Use a clear portrait around 1200 × 1500 px or larger."}</small></div><span>{images.length}{multiple ? " / 8" : ""}</span></div>
      <label className="website-image-upload">
        <input type="file" accept="image/png,image/jpeg,image/webp" multiple={multiple} onChange={onUpload} disabled={uploading || images.length >= (multiple ? 8 : 1)} />
        <span className="website-image-upload-icon">{uploading ? <Upload className="is-spinning" /> : <ImagePlus />}</span>
        <span><strong>{uploading ? "Uploading images…" : images.length ? "Add photos" : "Choose images"}</strong><small>PNG, JPEG, or WebP · up to 10 MB each</small></span>
      </label>
      {images.length > 0 && <div className={`website-image-thumbnails ${multiple ? "is-gallery" : ""}`}>
        {images.map((image, index) => (
          <div className="website-image-thumbnail" key={`${image}-${index}`}>
            <Image src={image} alt={`Selected image ${index + 1}`} fill unoptimized sizes="120px" />
            <button type="button" onClick={() => onRemove(image)} aria-label={`Remove image ${index + 1}`}><X size={14} /></button>
            {multiple && index === 0 && <span>Cover</span>}
          </div>
        ))}
      </div>}
      {error && <p className="website-upload-error" role="alert">{error}</p>}
    </div>
  );
}
