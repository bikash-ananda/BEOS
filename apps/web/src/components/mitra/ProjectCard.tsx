"use client";

import Image from "next/image";

export type ProjectStatus = "Running" | "Upcoming" | "Completed";

export type Project = {
  id: string;
  title: string;
  category: string;
  description: string;
  technologies: string[];
  status: ProjectStatus;
  image?: string;
};

type ProjectCardProps = {
  project: Project;
};

const statusStyles: Record<ProjectStatus, string> = {
  Running: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Upcoming: "bg-amber-50 text-amber-700 border-amber-200",
  Completed: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-500 hover:-translate-y-2 hover:shadow-2xl">
      {/* Project image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        {project.image ? (
          <Image
            src={project.image}
            alt={project.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#102b45] via-[#173f67] to-[#e55a2f]">
            <div className="text-center text-white">
              <div className="text-5xl font-black tracking-tight">MITRA</div>
              <div className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-white/70">
                Engineering · Technology · Innovation
              </div>
            </div>
          </div>
        )}

        {/* Image overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#102b45]/80 via-transparent to-transparent opacity-70" />

        {/* Project ID */}
        <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-[#102b45]/80 px-3 py-1.5 text-[10px] font-bold tracking-[0.15em] text-white backdrop-blur">
          {project.id}
        </div>

        {/* Status */}
        <div
          className={`absolute right-4 top-4 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur ${statusStyles[project.status]}`}
        >
          {project.status}
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e55a2f]">
          {project.category}
        </p>

        <h3 className="mt-2 text-xl font-black tracking-tight text-[#13283d]">
          {project.title}
        </h3>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {project.description}
        </p>

        {/* Technologies */}
        <div className="mt-5 flex flex-wrap gap-2">
          {project.technologies.map((technology) => (
            <span
              key={technology}
              className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600"
            >
              {technology}
            </span>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
          <span className="text-xs font-semibold text-slate-400">
            MITRA Engineering
          </span>

          <button
            type="button"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#102b45] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#e55a2f]"
            aria-label={`View ${project.title} project`}
          >
            View project
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </article>
  );
}