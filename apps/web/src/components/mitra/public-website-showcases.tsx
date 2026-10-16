"use client";

import { useEffect, useState } from "react";
import type { WebsiteContentData, WebsiteProject, WebsiteTeamMember } from "@/lib/public-content";
import { DEFAULT_PROJECTS } from "./ProjectSection";
import { DEFAULT_TEAM_MEMBERS } from "./TeamSection";
import ProjectCard from "./ProjectCard";
import TeamCard from "./TeamCard";

function usePublicWebsiteContent() {
  const [content, setContent] = useState<WebsiteContentData | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/v1/website/content", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Website content is unavailable");
        return response.json() as Promise<WebsiteContentData>;
      })
      .then((value) => { if (active) setContent(value); })
      .catch(() => { if (active) setContent(null); });
    return () => { active = false; };
  }, []);
  return content;
}

export function PublicProjectsShowcase({ contactHref }: { contactHref: string }) {
  const content = usePublicWebsiteContent();
  const projects: WebsiteProject[] = content?.initialized ? content.projects : DEFAULT_PROJECTS;
  const [filter, setFilter] = useState<WebsiteProject["status"] | "All">("All");
  const filtered = filter === "All" ? projects : projects.filter((project) => project.status === filter);
  return (
    <div className="public-project-showcase">
      <div className="mitra-portfolio-toolbar" aria-label="Filter projects">
        {(["All", "Running", "Upcoming", "Completed"] as const).map((status) => (
          <button key={status} type="button" className={filter === status ? "is-active" : ""} onClick={() => setFilter(status)} aria-pressed={filter === status}>
            {status === "Completed" ? "Finished" : status === "Running" ? "In progress" : status === "Upcoming" ? "Upcoming" : "All work"}
            <span>{status === "All" ? projects.length : projects.filter((project) => project.status === status).length}</span>
          </button>
        ))}
      </div>
      {filtered.length ? (
        <div className="mitra-portfolio-grid">
          {filtered.map((project) => <ProjectCard key={project.id} project={project} contactHref={contactHref} />)}
        </div>
      ) : (
        <div className="public-content-empty"><strong>More project stories are on the way.</strong><p>Check back soon to see what the team is building.</p></div>
      )}
    </div>
  );
}

export function PublicTeamShowcase() {
  const content = usePublicWebsiteContent();
  const members: WebsiteTeamMember[] = content?.initialized ? content.teamMembers : DEFAULT_TEAM_MEMBERS;
  return members.length ? (
    <div className="mitra-team-grid mitra-people-grid">
      {members.map((member) => <TeamCard key={member.id} member={member} />)}
    </div>
  ) : (
    <div className="public-content-empty"><strong>Our team profiles are being updated.</strong><p>Please check back soon to meet the people behind our work.</p></div>
  );
}
