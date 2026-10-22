"use client";

import Image from "next/image";
import { ExternalLink, Images, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { WebsiteProject } from "@/lib/public-content";

export type ProjectStatus = WebsiteProject["status"];
export type Project = WebsiteProject;

type ProjectCardProps = {
  project: Project;
  contactHref?: string;
};

const statusStyles: Record<ProjectStatus, string> = {
  Running: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Upcoming: "bg-amber-50 text-amber-700 border-amber-200",
  Completed: "bg-blue-50 text-blue-700 border-blue-200",
};

export default function ProjectCard({ project, contactHref = "#contact" }: ProjectCardProps) {
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const images = project.images?.length
    ? project.images
    : project.image
      ? [project.image]
      : [];
  const cover = images[0];
  useEffect(() => {
    if (galleryIndex === null) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGalleryIndex(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [galleryIndex]);
  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-500 hover:-translate-y-2 hover:shadow-2xl">
      {/* Project image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        {cover ? (
          <Image
            src={cover}
            alt={project.title}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
            className="object-cover transition duration-700 group-hover:scale-105"
            style={{ objectPosition: project.imagePosition ?? "50% 50%" }}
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
        {images.length > 1 && (
          <button
            type="button"
            className="absolute bottom-4 right-4 inline-flex min-h-9 items-center gap-2 rounded-xl border border-white/20 bg-[#102b45]/80 px-3 text-xs font-bold text-white backdrop-blur transition hover:bg-[#e55a2f]"
            onClick={() => setGalleryIndex(0)}
            aria-label={`Open ${images.length} project images for ${project.title}`}
          >
            <Images size={15} /> {images.length} photos
          </button>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e55a2f]">
          {project.category}
        </p>

        <h3 className="mt-2 text-xl font-black tracking-tight text-[#13283d]">
          {project.title}
        </h3>

        {project.client && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#e55a2f]" />
            Client: {project.client}
          </p>
        )}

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
            {project.client ? `Client: ${project.client}` : "MITRA Engineering"}
          </span>

          <a
            href={project.linkUrl || contactHref}
            target={project.linkUrl ? "_blank" : undefined}
            rel={project.linkUrl ? "noreferrer" : undefined}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#102b45] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#e55a2f]"
            aria-label={project.linkUrl ? `Open ${project.title} project link` : `Ask us about ${project.title}`}
          >
            {project.linkUrl ? "View project" : "Ask about project"}
            {project.linkUrl ? <ExternalLink size={15} /> : <span aria-hidden="true">→</span>}
          </a>
        </div>
      </div>
      {galleryIndex !== null && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-[#081b2c]/95 p-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${project.title} image gallery`}
          onClick={() => setGalleryIndex(null)}
        >
          <button
            type="button"
            className="absolute right-5 top-5 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
            aria-label="Close image gallery"
            onClick={() => setGalleryIndex(null)}
          ><X /></button>
          <div className="w-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-black/30">
              <Image src={images[galleryIndex]} alt={`${project.title} photo ${galleryIndex + 1}`} fill unoptimized sizes="90vw" className="object-contain" />
            </div>
            <div className="mt-4 flex items-center justify-between text-sm font-semibold text-white/80">
              <button type="button" disabled={galleryIndex === 0} onClick={() => setGalleryIndex((value) => Math.max(0, (value ?? 0) - 1))} className="rounded-lg border border-white/15 px-4 py-2 disabled:opacity-35">Previous</button>
              <span>{galleryIndex + 1} / {images.length}</span>
              <button type="button" disabled={galleryIndex === images.length - 1} onClick={() => setGalleryIndex((value) => Math.min(images.length - 1, (value ?? 0) + 1))} className="rounded-lg border border-white/15 px-4 py-2 disabled:opacity-35">Next</button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
