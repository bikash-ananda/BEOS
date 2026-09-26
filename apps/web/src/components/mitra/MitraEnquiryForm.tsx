"use client";

import type { FormEvent } from "react";
import { usePublicLanguage } from "./PublicLanguageProvider";

const PUBLIC_ENQUIRY_EMAIL = "bikashananda40@gmail.com";

export default function MitraEnquiryForm() {
  const { messages } = usePublicLanguage();
  const copy = messages.enquiry;

  function prepareEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const subject = `${copy.title} — ${String(formData.get("name"))}`;
    const body = [
      `${copy.name}: ${String(formData.get("name"))}`,
      `${copy.email}: ${String(formData.get("email"))}`,
      `${copy.company}: ${String(formData.get("company") || "—")}`,
      "",
      copy.project,
      String(formData.get("project")),
    ].join("\n");
    window.location.href = `mailto:${PUBLIC_ENQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <section id="contact" className="mitra-enquiry mitra-section">
      <div className="mitra-enquiry-copy">
        <p className="mitra-eyebrow">{copy.eyebrow}</p>
        <h2>{copy.title}</h2>
        <p>{copy.description}</p>
        <a href={`mailto:${PUBLIC_ENQUIRY_EMAIL}`}>
          {copy.emailLink} <span>{PUBLIC_ENQUIRY_EMAIL}</span>
        </a>
      </div>
      <form className="mitra-enquiry-form" onSubmit={prepareEmail}>
        <label>
          <span>{copy.name}</span>
          <input name="name" autoComplete="name" required maxLength={120} />
        </label>
        <label>
          <span>{copy.email}</span>
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <label>
          <span>{copy.company}</span>
          <input name="company" autoComplete="organization" maxLength={160} />
        </label>
        <label className="mitra-enquiry-project">
          <span>{copy.project}</span>
          <textarea name="project" required rows={4} maxLength={3000} />
        </label>
        <button className="mitra-button mitra-button-primary" type="submit">
          {copy.submit} <span aria-hidden="true">↗</span>
        </button>
        <p className="mitra-enquiry-privacy">{copy.privacy}</p>
      </form>
    </section>
  );
}
