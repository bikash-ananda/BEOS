"use client";

import { useState, type FormEvent } from "react";
import { apiFetch, jsonBody } from "@/lib/api";
import { usePublicLanguage } from "./PublicLanguageProvider";

const PUBLIC_ENQUIRY_EMAIL = "bikashananda40@gmail.com";

export default function MitraEnquiryForm() {
  const { language, messages } = usePublicLanguage();
  const copy = messages.enquiry;
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );
  const [error, setError] = useState("");

  async function submitEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    setState("sending");
    setError("");

    try {
      await apiFetch<{ received: boolean }>("/public/enquiries", {
        method: "POST",
        ...jsonBody({
          name: String(formData.get("name") ?? "").trim(),
          email: String(formData.get("email") ?? "").trim(),
          company: String(formData.get("company") ?? "").trim() || undefined,
          country: String(formData.get("country") ?? "").trim(),
          need: String(formData.get("need") ?? "").trim(),
          message: String(formData.get("message") ?? "").trim(),
          lang: language,
          website: String(formData.get("website") ?? ""),
        }),
      });
      form.reset();
      setState("sent");
    } catch (submissionError) {
      setState("error");
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : copy.submitError,
      );
    }
  }

  return (
    <section id="contact" className="mitra-enquiry mitra-section">
      <div className="mitra-enquiry-copy">
        <p className="mitra-eyebrow">{copy.eyebrow}</p>
        <h2>{copy.title}</h2>
        <p>{copy.submissionDescription}</p>
        <a href={`mailto:${PUBLIC_ENQUIRY_EMAIL}`}>
          {copy.emailLink} <span>{PUBLIC_ENQUIRY_EMAIL}</span>
        </a>
      </div>
      <form className="mitra-enquiry-form" onSubmit={submitEnquiry}>
        <label>
          <span>{copy.name}</span>
          <input
            name="name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
          />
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
        <label>
          <span>{copy.country}</span>
          <input
            name="country"
            autoComplete="country-name"
            required
            minLength={2}
            maxLength={100}
          />
        </label>
        <label>
          <span>{copy.need}</span>
          <input name="need" required minLength={1} maxLength={80} />
        </label>
        <label className="mitra-enquiry-project">
          <span>{copy.message}</span>
          <textarea
            name="message"
            required
            minLength={20}
            rows={4}
            maxLength={4000}
          />
        </label>
        <input
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="mitra-enquiry-honeypot"
        />
        <button
          className="mitra-button mitra-button-primary"
          type="submit"
          disabled={state === "sending"}
        >
          {state === "sending" ? copy.sending : copy.submit}
          {state !== "sending" && <span aria-hidden="true">↗</span>}
        </button>
        {state === "sent" && (
          <p className="mitra-enquiry-feedback is-success" role="status">
            {copy.sent}
          </p>
        )}
        {state === "error" && (
          <p className="mitra-enquiry-feedback is-error" role="alert">
            {error || copy.submitError}
          </p>
        )}
        <p className="mitra-enquiry-privacy">{copy.submissionNote}</p>
      </form>
    </section>
  );
}
