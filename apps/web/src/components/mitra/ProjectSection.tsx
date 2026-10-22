"use client";

import { useState } from "react";
import ProjectCard, { Project } from "./ProjectCard";

export const runningProjects: Project[] = [
  {
    id: "MITRA-GHA-001",
    title: "Green House Automation",
    category: "AgriTech · IoT · Automation",
    client: "District Agriculture Development Office Kaski",
    description:
      "A connected greenhouse initiative focused on monitoring growing conditions and supporting informed irrigation and environmental control. The work brings sensors, automation and practical monitoring together for Kaski's agricultural development programme.",
    technologies: ["IoT", "Sensors", "Automation", "Climate Control", "Data Analytics"],
    status: "Running",
    image: "/site/iot.svg",
  },
  {
    id: "MITRA-WM-001",
    title: "Wildlife Management",
    category: "AI · IoT · Conservation Technology",
    client: "Pokhara Metropolitan City",
    description:
      "A city-focused initiative exploring digital tools for wildlife observation and response coordination. Connected field data, monitoring workflows and practical alerts aim to help teams make timely, informed decisions.",
    technologies: ["AI", "Computer Vision", "Camera Traps", "IoT", "Automation"],
    status: "Running",
    image: "/site/pokhara.svg",
  },
  {
    id: "MITRA-ERP-001",
    title: "ERP with Business Management & IoT",
    category: "ERP · Business Software · IoT Integration",
    client: "B & B Machinery",
    description:
      "A business management platform pairing core ERP workflows with IoT-ready operational visibility. The goal is to bring business records and machine-related information into a more coherent, useful daily workflow.",
    technologies: ["ERP", "IoT", "Web", "Cloud", "Business Intelligence"],
    status: "Running",
    image: "/site/workshop.svg",
  },
  {
    id: "MITRA-RA-001",
    title: "Robotic Agriculture",
    category: "Robotics · AgriTech · AI",
    client: "Nepal Agro Product And Research Center",
    description:
      "A research-and-development project exploring how robotics and sensing can support agricultural work. It focuses on practical prototypes, field awareness and potential automation shaped for Nepal's agro-research sector.",
    technologies: ["Robotics", "AI", "Computer Vision", "Automation", "AgriTech"],
    status: "Running",
    image: "/site/mechanical.svg",
  },
  {
    id: "MITRA-AI-001",
    title: "AI Assistance IoT",
    category: "Artificial Intelligence · IoT · Smart Systems",
    client: "Mitra Solution",
    description:
      "An initiative exploring AI-assisted experiences connected to IoT devices. It brings device data, useful guidance and accessible controls together to support more responsive smart systems.",
    technologies: ["AI", "LLM", "IoT", "Automation", "Edge Computing"],
    status: "Running",
    image: "/site/hero.svg",
  },
];

export const upcomingProjects: Project[] = [
  {
    id: "MITRA-EN-001",
    title: "Power & Energy",
    category: "Energy Engineering · Research",
    description:
      "Research and engineering initiatives focused on practical power and energy systems for a more efficient and sustainable future.",
    technologies: ["Power", "Energy", "Automation", "Engineering"],
    status: "Upcoming",
    image: "/site/solar.svg",
  },
  {
    id: "MITRA-SH-001",
    title: "Solar & Hydro",
    category: "Renewable Energy",
    description:
      "Future renewable-energy projects exploring solar and hydro technologies, energy management and practical deployment in Nepal.",
    technologies: ["Solar", "Hydro", "Power Electronics", "Energy"],
    status: "Upcoming",
    image: "/site/solar.svg",
  },
  {
    id: "MITRA-DC-001",
    title: "Data Center Engineering",
    category: "Digital Infrastructure",
    description:
      "A future engineering direction combining electrical power, cooling, networking, monitoring, security and reliable digital infrastructure.",
    technologies: ["Power", "Cooling", "Networking", "IoT", "Infrastructure"],
    status: "Upcoming",
    image: "/site/workshop.svg",
  },
  {
    id: "MITRA-HR-001",
    title: "Humanoid Robotics",
    category: "Robotics · AI · Research",
    description:
      "Long-term research into intelligent robotic systems combining mechanical design, electronics, embedded control, AI and human interaction.",
    technologies: ["Robotics", "AI", "Embedded", "Computer Vision", "Control"],
    status: "Upcoming",
    image: "/site/iot.svg",
  },
];

export const DEFAULT_PROJECTS: Project[] = [
  ...runningProjects,
  ...upcomingProjects,
];

export default function ProjectSection() {
  const [tab, setTab] = useState<"running" | "upcoming">("running");

  const projects = tab === "running" ? runningProjects : upcomingProjects;

  return (
    <section
      id="projects"
      className="bg-[#f7f8fa] px-5 py-24 sm:px-8 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section heading */}
        <div className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#e55a2f]">
            Projects & Innovation
          </p>

          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#13283d] sm:text-4xl lg:text-5xl">
            From engineering ideas to practical systems.
          </h2>

          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
            Our work brings together engineering, electronics, software,
            artificial intelligence, IoT, robotics and automation to solve
            real-world problems.
          </p>
        </div>

        {/* Project tabs */}
        <div className="mt-10 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setTab("running")}
            className={`min-h-12 rounded-full px-6 py-3 text-sm font-bold transition ${
              tab === "running"
                ? "bg-[#102b45] text-white shadow-lg"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#102b45]"
            }`}
          >
            Running Projects
            <span className="ml-2 opacity-60">
              {runningProjects.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("upcoming")}
            className={`min-h-12 rounded-full px-6 py-3 text-sm font-bold transition ${
              tab === "upcoming"
                ? "bg-[#102b45] text-white shadow-lg"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#102b45]"
            }`}
          >
            Upcoming & Research
            <span className="ml-2 opacity-60">
              {upcomingProjects.length}
            </span>
          </button>
        </div>

        {/* Project grid */}
        <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>

        {/* Engineering statement */}
        <div className="mt-16 overflow-hidden rounded-3xl bg-[#102b45] p-8 text-white sm:p-10">
          <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-300">
                MITRA Engineering
              </p>

              <h3 className="mt-3 max-w-3xl text-2xl font-black sm:text-3xl">
                Engineering, technology and innovation working together.
              </h3>

              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">
                Many of our projects cross traditional engineering boundaries.
                Electrical systems can connect with electronics. Electronics
                can connect with software. Software can connect with AI and
                IoT. Mechanical systems can become robotics. Agriculture can
                become an intelligent automated system.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
              {[
                ["01", "Engineering"],
                ["02", "Technology"],
                ["03", "Research"],
                ["04", "Innovation"],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4"
                >
                  <div className="text-xs font-bold text-orange-300">
                    {number}
                  </div>
                  <div className="mt-1 text-sm font-bold">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
