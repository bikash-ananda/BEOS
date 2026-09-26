"use client";

import { useState } from "react";
import ProjectCard, { Project } from "./ProjectCard";

const runningProjects: Project[] = [
  {
    id: "MITRA-SF-001",
    title: "Smart Farming",
    category: "AgriTech · IoT · Robotics",
    description:
      "An integrated smart farming platform combining IoT sensors, agricultural monitoring, automation, robotics and intelligent decision support for practical modern farming.",
    technologies: ["IoT", "Sensors", "Robotics", "AI", "Automation"],
    status: "Running",
    image: "/mitra/projects/smart-farming/smart-farming-01.jpg",
  },
  {
    id: "MITRA-WM-001",
    title: "Wildlife Management",
    category: "AI · IoT · Protection Technology",
    description:
      "Technology-based wildlife management combining cameras, sensors, intelligent detection and automated responses to support agricultural and community protection.",
    technologies: ["AI", "Computer Vision", "Camera", "IoT", "Automation"],
    status: "Running",
    image: "/mitra/projects/wildlife-management/wildlife-01.jpg",
  },
  {
    id: "MITRA-AHA-001",
    title: "AI Human Assistance",
    category: "Artificial Intelligence · Software",
    description:
      "AI-assisted systems designed to help people access information, complete tasks and interact with digital services more naturally.",
    technologies: ["AI", "LLM", "Automation", "Web", "Voice"],
    status: "Running",
    image: "/mitra/projects/ai-human-assistance/ai-human-01.jpg",
  },
  {
    id: "MITRA-RJS-001",
    title: "Remote Job Service",
    category: "Software · Digital Platform",
    description:
      "A digital platform concept connecting people, technical work and remote services through modern software and communication technologies.",
    technologies: ["Web", "Cloud", "AI", "Remote Operations"],
    status: "Running",
    image: "/mitra/projects/remote-job-service/remote-job-01.jpg",
  },
  {
    id: "MITRA-EL-001",
    title: "Electrical Engineering",
    category: "Electrical Engineering",
    description:
      "Electrical engineering projects covering practical power, wiring, control, installation, maintenance and engineering system solutions.",
    technologies: ["Electrical", "Power", "Control", "Installation"],
    status: "Running",
    image: "/mitra/projects/electrical/electrical-01.jpg",
  },
  {
    id: "MITRA-EE-001",
    title: "Electronic Engineering",
    category: "Electronics · Embedded Systems",
    description:
      "Electronic engineering work involving circuit development, embedded systems, PCB design, sensors, controllers and connected devices.",
    technologies: ["Electronics", "PCB", "Embedded", "Sensors", "IoT"],
    status: "Running",
    image: "/mitra/projects/electronics/electronics-01.jpg",
  },
  {
    id: "MITRA-CE-001",
    title: "Civil Engineering",
    category: "Civil Engineering · Infrastructure",
    description:
      "Civil engineering and construction work supporting practical infrastructure, structural development and engineering projects.",
    technologies: ["Civil", "Construction", "Infrastructure", "Engineering"],
    status: "Running",
    image: "/mitra/projects/civil/civil-01.jpg",
  },
  {
    id: "MITRA-ME-001",
    title: "Mechanical Engineering",
    category: "Mechanical · Automation",
    description:
      "Mechanical engineering projects combining machines, mechanisms, fabrication and automation for practical engineering applications.",
    technologies: ["Mechanical", "Machines", "Fabrication", "Automation"],
    status: "Running",
    image: "/mitra/projects/mechanical/mechanical-01.jpg",
  },
  {
    id: "MITRA-SW-001",
    title: "Software & IT",
    category: "Software · IT · Digital Systems",
    description:
      "Custom software platforms, business systems, websites, digital services and intelligent applications for organizations and businesses.",
    technologies: ["Web", "Mobile", "AI", "Cloud", "Business Systems"],
    status: "Running",
    image: "/mitra/projects/software/software-01.jpg",
  },
];

const upcomingProjects: Project[] = [
  {
    id: "MITRA-EN-001",
    title: "Power & Energy",
    category: "Energy Engineering · Research",
    description:
      "Research and engineering initiatives focused on practical power and energy systems for a more efficient and sustainable future.",
    technologies: ["Power", "Energy", "Automation", "Engineering"],
    status: "Upcoming",
    image: "/mitra/projects/energy/energy-01.jpg",
  },
  {
    id: "MITRA-SH-001",
    title: "Solar & Hydro",
    category: "Renewable Energy",
    description:
      "Future renewable-energy projects exploring solar and hydro technologies, energy management and practical deployment in Nepal.",
    technologies: ["Solar", "Hydro", "Power Electronics", "Energy"],
    status: "Upcoming",
    image: "/mitra/projects/energy/solar-hydro-01.jpg",
  },
  {
    id: "MITRA-DC-001",
    title: "Data Center Engineering",
    category: "Digital Infrastructure",
    description:
      "A future engineering direction combining electrical power, cooling, networking, monitoring, security and reliable digital infrastructure.",
    technologies: ["Power", "Cooling", "Networking", "IoT", "Infrastructure"],
    status: "Upcoming",
    image: "/mitra/projects/data-centers/data-center-01.jpg",
  },
  {
    id: "MITRA-HR-001",
    title: "Humanoid Robotics",
    category: "Robotics · AI · Research",
    description:
      "Long-term research into intelligent robotic systems combining mechanical design, electronics, embedded control, AI and human interaction.",
    technologies: ["Robotics", "AI", "Embedded", "Computer Vision", "Control"],
    status: "Upcoming",
    image: "/mitra/projects/humanoid-robots/humanoid-01.jpg",
  },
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