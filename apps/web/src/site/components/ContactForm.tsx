"use client";

import { useState, type FormEvent } from "react";
import type { SiteContent } from "../content/types";

type Copy = SiteContent["contact"]["form"];
type State = "idle" | "sending" | "ok" | "error";

export default function ContactForm({
  copy,
  lang,
}: {
  copy: Copy;
  lang: string;
}) {
  const [state, setState] = useState<State>("idle");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setState("sending");
    try {
      const response = await fetch("/api/v1/public/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, lang }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error(String(response.status));
      form.reset();
      setState("ok");
    } catch {
      setState("error");
    }
  }

  return (
    <form className="s-form" onSubmit={onSubmit} noValidate={false}>
      <div className="s-form-row">
        <div className="s-field">
          <label htmlFor="c-name">{copy.name}</label>
          <input id="c-name" name="name" required minLength={2} maxLength={120} autoComplete="name" />
        </div>
        <div className="s-field">
          <label htmlFor="c-email">{copy.email}</label>
          <input id="c-email" name="email" type="email" required maxLength={254} autoComplete="email" />
        </div>
      </div>
      <div className="s-form-row">
        <div className="s-field">
          <label htmlFor="c-company">{copy.company}</label>
          <input id="c-company" name="company" maxLength={160} autoComplete="organization" />
        </div>
        <div className="s-field">
          <label htmlFor="c-country">{copy.country}</label>
          <input id="c-country" name="country" required maxLength={100} autoComplete="country-name" />
        </div>
      </div>
      <div className="s-field">
        <label htmlFor="c-need">{copy.need}</label>
        <select id="c-need" name="need" required defaultValue="">
          <option value="" disabled>
            -
          </option>
          {copy.needOptions.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <div className="s-field">
        <label htmlFor="c-message">{copy.message}</label>
        <textarea id="c-message" name="message" required minLength={20} maxLength={4000} />
      </div>
      <div className="s-hp" aria-hidden="true">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <p className="s-planner-note">{copy.privacy}</p>
      <div>
        <button className="s-btn s-btn-primary" type="submit" disabled={state === "sending"}>
          {state === "sending" ? copy.sending : copy.submit}
        </button>
      </div>
      <div aria-live="polite">
        {state === "ok" && <p className="s-status s-status-ok">{copy.success}</p>}
        {state === "error" && <p className="s-status s-status-err">{copy.error}</p>}
      </div>
    </form>
  );
}