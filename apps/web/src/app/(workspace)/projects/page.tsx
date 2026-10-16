import { Suspense } from "react";
import ProjectsWorkspace from "@/components/projects/projects-workspace";

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <main className="workspace-page">
          <p className="project-muted" role="status">Loading projects…</p>
        </main>
      }
    >
      <ProjectsWorkspace />
    </Suspense>
  );
}
