"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { PublicLanguageProvider, usePublicLanguage } from "./PublicLanguageProvider";
import MitraChat from "./MitraChat";
import MitraEnquiryForm from "./MitraEnquiryForm";
import PublicLanguageSwitcher from "./PublicLanguageSwitcher";
import ProjectCard from "./ProjectCard";
import TeamCard from "./TeamCard";
import { DEFAULT_PROJECTS } from "./ProjectSection";
import { DEFAULT_TEAM_MEMBERS } from "./TeamSection";
import type { WebsiteContentData, WebsiteProject, WebsiteTeamMember } from "@/lib/public-content";

const capabilityKeys = [
  "electrical",
  "electronics",
  "software",
  "ai",
  "automation",
  "robotics",
  "agriculture",
  "civil",
] as const;

function PublicScreen() {
  const { messages } = usePublicLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [portfolioFilter, setPortfolioFilter] = useState<WebsiteProject["status"] | "All">("All");
  const [websiteContent, setWebsiteContent] = useState<WebsiteContentData | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/website/content", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Public website content is unavailable");
        return response.json() as Promise<WebsiteContentData>;
      })
      .then((content) => {
        if (active) setWebsiteContent(content);
      })
      .catch(() => {
        if (active) setWebsiteContent(null);
      });
    return () => { active = false; };
  }, []);

  const projects: WebsiteProject[] = websiteContent?.initialized
    ? websiteContent.projects
    : DEFAULT_PROJECTS;
  const teamMembers: WebsiteTeamMember[] = websiteContent?.initialized
    ? websiteContent.teamMembers
    : DEFAULT_TEAM_MEMBERS;
  const landing = websiteContent?.initialized ? websiteContent.landing : undefined;
  const filteredProjects = portfolioFilter === "All"
    ? projects
    : projects.filter((project) => project.status === portfolioFilter);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    setMenuOpen(false);
  };

  const navItems = [
    ["about", messages.nav.about],
    ["services", messages.nav.services],
    ["projects", messages.nav.projects],
    ["industries", messages.nav.industries],
    ["technology", messages.nav.technology],
    ["process", messages.nav.process],
    ["contact", messages.nav.contact],
  ] as const;

  return (
    <>
      <main className="mitra-site">
        <div className="mitra-grid" aria-hidden="true" />
        <div className="mitra-orb mitra-orb-one" aria-hidden="true" />
        <div className="mitra-orb mitra-orb-two" aria-hidden="true" />

        <header className="mitra-header">
          <Link
            className="mitra-brand"
            href="/login"
            aria-label={messages.nav.login}
            title={messages.brand.meaning}
          >
            <span className="mitra-mark" aria-hidden="true">M</span>
            <span>
              <strong>MITRA</strong>
              <small>{messages.brand.subtitle}</small>
            </span>
          </Link>

          <nav
            id="mitra-primary-navigation"
            className={`mitra-nav ${menuOpen ? "is-open" : ""}`}
            aria-label={messages.nav.menu}
          >
            {navItems.map(([id, label]) => (
              <button key={id} onClick={() => scrollTo(id)}>{label}</button>
            ))}
          </nav>

          <div className="mitra-header-actions">
            <PublicLanguageSwitcher />
            <button
              className="mitra-menu-button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label={messages.nav.menu}
              aria-expanded={menuOpen}
              aria-controls="mitra-primary-navigation"
            >
              <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
            </button>
          </div>
        </header>

        <section id="home" className="mitra-hero">
          <div className="mitra-hero-copy">
            <p className="mitra-eyebrow">{landing?.heroEyebrow || messages.hero.eyebrow}</p>
            <h1>{landing?.heroTitle || messages.hero.title}</h1>
            <p className="mitra-hero-description">{landing?.heroDescription || messages.hero.description}</p>
            <div className="mitra-actions">
              <button
                className="mitra-button mitra-button-primary"
                onClick={() => scrollTo("projects")}
              >
                {landing?.heroPrimary || messages.hero.primary} <span aria-hidden="true">→</span>
              </button>
              <button
                className="mitra-button mitra-button-secondary"
                onClick={() => scrollTo("contact")}
              >
                {landing?.heroSecondary || messages.hero.secondary}
              </button>
            </div>
            <div className="mitra-hero-pillars" aria-label={messages.brand.subtitle}>
              <span>{messages.hero.intelligence}</span>
              <span>{messages.hero.connected}</span>
              <span>{messages.hero.engineered}</span>
            </div>
          </div>

          <div className={`mitra-hero-visual ${landing?.heroImage ? "has-managed-image" : ""}`} aria-hidden="true">
            {landing?.heroImage ? (
              <Image src={landing.heroImage} alt="" fill unoptimized priority sizes="(max-width: 800px) 100vw, 50vw" className="mitra-managed-hero-image" />
            ) : <div
              className="mitra-engine"
              onPointerMove={(event) => {
                if (event.pointerType !== "mouse") return;
                const bounds = event.currentTarget.getBoundingClientRect();
                const x = (event.clientX - bounds.left) / bounds.width - 0.5;
                const y = (event.clientY - bounds.top) / bounds.height - 0.5;
                event.currentTarget.style.setProperty("--tilt-x", `${-y * 10}deg`);
                event.currentTarget.style.setProperty("--tilt-y", `${x * 10}deg`);
              }}
              onPointerLeave={(event) => {
                event.currentTarget.style.removeProperty("--tilt-x");
                event.currentTarget.style.removeProperty("--tilt-y");
              }}
            >
              <div className="mitra-engine-core">M</div>
              <div className="mitra-ring mitra-ring-one" />
              <div className="mitra-ring mitra-ring-two" />
              <div className="mitra-ring mitra-ring-three" />
            </div>}
          </div>
        </section>

        <section id="about" className="mitra-section mitra-about">
          <div>
            <p className="mitra-eyebrow">{messages.about.eyebrow}</p>
            <h2>{landing?.aboutTitle || messages.about.title}</h2>
          </div>
          <div className="mitra-section-text">
            <p>{landing?.aboutDescription || messages.about.text}</p>
            <div className="mitra-rule" />
            <strong>{messages.trust.company}</strong>
            <div className="mitra-mission-vision">
              <article>
                <h3>{messages.about.missionLabel}</h3>
                <p>{landing?.mission || messages.about.mission}</p>
              </article>
              <article>
                <h3>{messages.about.visionLabel}</h3>
                <p>{landing?.vision || messages.about.vision}</p>
              </article>
            </div>
          </div>
        </section>

        <section id="capabilities" className="mitra-section">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.capabilities.eyebrow}</p>
            <h2>{messages.capabilities.title}</h2>
          </div>
          <div className="mitra-capability-grid">
            {capabilityKeys.map((key, index) => (
              <article className="mitra-capability mitra-interactive" key={key}>
                <span className="mitra-index">{String(index + 1).padStart(2, "0")}</span>
                <div className="mitra-capability-icon" aria-hidden="true">
                  {["⚡", "◈", "</>", "AI", "◎", "◌", "✦", "⌂"][index]}
                </div>
                <h3>{messages.capabilities[key]}</h3>
              </article>
            ))}
          </div>
        </section>

        <section id="services" className="mitra-section">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.services.eyebrow}</p>
            <h2>{messages.services.title}</h2>
            <p className="mitra-section-lead">{messages.services.description}</p>
          </div>
          <div className="mitra-info-grid">
            {messages.services.items.map((item, index) => (
              <article className="mitra-info-card mitra-interactive" key={item.title}>
                <span className="mitra-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="solutions" className="mitra-section mitra-solutions">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.solutions.eyebrow}</p>
            <h2>{messages.solutions.title}</h2>
            <p className="mitra-section-lead">{messages.solutions.description}</p>
          </div>
          <div className="mitra-info-grid">
            {messages.solutions.items.map((item, index) => (
              <article className="mitra-info-card mitra-interactive" key={item.title}>
                <span className="mitra-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="industries" className="mitra-section">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.industries.eyebrow}</p>
            <h2>{messages.industries.title}</h2>
            <p className="mitra-section-lead">{messages.industries.description}</p>
          </div>
          <ul className="mitra-tag-list">
            {messages.industries.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>

        <section id="projects" className="mitra-section">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.projects.eyebrow}</p>
            <h2>{messages.projects.title}</h2>
            <p className="mitra-section-lead">{messages.projects.notice}</p>
          </div>
          <div className="mitra-portfolio-toolbar" aria-label="Filter projects">
            {(["All", "Running", "Upcoming", "Completed"] as const).map((status) => {
              const count = status === "All"
                ? projects.length
                : projects.filter((project) => project.status === status).length;
              return (
                <button
                  key={status}
                  type="button"
                  className={portfolioFilter === status ? "is-active" : ""}
                  onClick={() => setPortfolioFilter(status)}
                  aria-pressed={portfolioFilter === status}
                >
                  {status === "Completed" ? "Finished" : status === "Running" ? "In progress" : status === "Upcoming" ? "Upcoming" : "All work"}
                  <span>{count}</span>
                </button>
              );
            })}
          </div>
          {filteredProjects.length ? (
            <div className="mitra-portfolio-grid">
              {filteredProjects.map((project) => (
                <ProjectCard key={project.id} project={project} />
              ))}
            </div>
          ) : (
            <div className="mitra-portfolio-empty">
              <span>Portfolio update in progress</span>
              <p>Our next project story will appear here soon.</p>
            </div>
          )}
        </section>

        <section id="technology" className="mitra-section mitra-technology">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.technology.eyebrow}</p>
            <h2>{messages.technology.title}</h2>
            <p className="mitra-section-lead">{messages.technology.description}</p>
          </div>
          <ul className="mitra-tag-list">
            {messages.technology.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className="mitra-honesty-note">{messages.technology.productNote}</p>
        </section>

        <section id="process" className="mitra-section">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.process.eyebrow}</p>
            <h2>{messages.process.title}</h2>
            <p className="mitra-section-lead">{messages.process.description}</p>
          </div>
          <ol className="mitra-process-grid">
            {messages.process.steps.map((step, index) => (
              <li className="mitra-info-card" key={step.title}>
                <span className="mitra-index">{String(index + 1).padStart(2, "0")}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="products" className="mitra-section mitra-product-note">
          <div>
            <p className="mitra-eyebrow">{messages.products.eyebrow}</p>
            <h2>{messages.products.title}</h2>
            <p>{messages.products.description}</p>
          </div>
          <div>
            <p>{messages.products.availability}</p>
            <button className="mitra-button mitra-button-secondary" onClick={() => scrollTo("contact")}>
              {messages.products.request} <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>

        <section id="support" className="mitra-section">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.support.eyebrow}</p>
            <h2>{messages.support.title}</h2>
            <p className="mitra-section-lead">{messages.support.description}</p>
          </div>
          <ul className="mitra-support-list">
            <li>{messages.support.installation}</li>
            <li>{messages.support.maintenance}</li>
            <li>{messages.support.troubleshooting}</li>
            <li>{messages.support.amc}</li>
          </ul>
          <p className="mitra-honesty-note">{messages.support.terms}</p>
        </section>

        <section id="resources" className="mitra-section mitra-resource">
          <div>
            <p className="mitra-eyebrow">{messages.resources.eyebrow}</p>
            <h2>{messages.resources.title}</h2>
            <p>{messages.resources.description}</p>
          </div>
          <p className="mitra-honesty-note">{messages.resources.notice}</p>
        </section>

        <section id="team" className="mitra-section mitra-team">
          <div className="mitra-section-heading">
            <p className="mitra-eyebrow">{messages.team.eyebrow}</p>
            <h2>{messages.team.title}</h2>
            <p className="mitra-section-lead">{messages.team.description}</p>
          </div>
          <div className="mitra-team-grid mitra-people-grid">
            {teamMembers.map((member) => (
              <TeamCard key={member.id} member={member} />
            ))}
          </div>
        </section>

        <section id="innovation" className="mitra-section mitra-innovation">
          <div className="mitra-innovation-main">
            <p className="mitra-eyebrow">{messages.innovation.eyebrow}</p>
            <h2>{messages.innovation.title}</h2>
            <p>{messages.innovation.text}</p>
          </div>
          <div className="mitra-innovation-list">
            {[messages.innovation.ai, messages.innovation.iot, messages.innovation.green].map((item, index) => (
              <div key={item}><span>0{index + 1}</span><strong>{item}</strong></div>
            ))}
          </div>
        </section>

        <section id="company" className="mitra-section mitra-trust">
          <div>
            <p className="mitra-eyebrow">{messages.trust.eyebrow}</p>
            <h2>{messages.trust.title}</h2>
            <p>{messages.trust.description}</p>
          </div>
          <dl>
            <div><dt>{messages.trust.company}</dt><dd>{messages.trust.location}</dd></div>
            <div><dt>{messages.trust.established}</dt><dd>{messages.trust.proof}</dd></div>
          </dl>
        </section>

        <MitraEnquiryForm />

        <footer className="mitra-footer">
          <strong>{messages.footer.company}</strong>
          <nav aria-label={messages.nav.company}>
            {[
              ["solutions", messages.nav.solutions],
              ["products", messages.nav.products],
              ["resources", messages.nav.resources],
              ["support", messages.nav.support],
              ["company", messages.nav.company],
            ].map(([id, label]) => (
              <a key={id} href={`#${id}`}>{label}</a>
            ))}
          </nav>
          <span>{messages.footer.rights}</span>
        </footer>
      </main>
      <MitraChat />
    </>
  );
}

export default function MitraExperience() {
  return (
    <PublicLanguageProvider>
      <PublicScreen />
    </PublicLanguageProvider>
  );
}
