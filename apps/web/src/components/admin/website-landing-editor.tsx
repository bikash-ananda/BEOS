"use client";

import Image from "next/image";
import { ImagePlus, Save, Sparkles, Upload, X } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import type { WebsiteLandingContent, WebsiteTextItem } from "@/lib/public-content";
import { Button } from "../ui";

export function WebsiteLandingEditor({
  initial,
  saving,
  onSave,
}: {
  initial: WebsiteLandingContent;
  saving: boolean;
  onSave: (value: WebsiteLandingContent) => void;
}) {
  const [value, setValue] = useState<WebsiteLandingContent>(initial);
  const [itemsText, setItemsText] = useState({ pillars: itemsToText(initial.pillars), why: itemsToText(initial.why), process: itemsToText(initial.process) });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function upload(event: ChangeEvent<HTMLInputElement>, field: "heroImage" | "logoImage") {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    setUploading(true);
    setError("");
    try {
      const result = await apiFetch<{ imageUrl: string }>("/website/manage/media", { method: "POST", body: form });
      setValue((current) => ({ ...current, [field]: result.imageUrl }));
      toast.success(field === "logoImage" ? "Company logo uploaded" : "Landing page image uploaded");
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Image upload failed";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({ ...value, pillars: textToItems(itemsText.pillars), why: textToItems(itemsText.why), process: textToItems(itemsText.process) });
  }

  return (
    <form className="website-landing-editor" onSubmit={submit}>
      <header>
        <span className="website-landing-editor-icon"><Sparkles /></span>
        <div><p className="rail-label">Public homepage</p><h3>Landing page content</h3><p>Saved content appears on the live public website as soon as this version is deployed.</p></div>
      </header>
      <div className="website-editor-fields">
        <label><span>Hero eyebrow</span><input maxLength={120} value={value.heroEyebrow ?? ""} onChange={(event) => setValue({ ...value, heroEyebrow: event.target.value })} placeholder="Engineering · Technology · Innovation" /></label>
        <label><span>Hero title</span><input maxLength={180} value={value.heroTitle ?? ""} onChange={(event) => setValue({ ...value, heroTitle: event.target.value })} placeholder="Engineering tomorrow, together." /></label>
        <label className="website-editor-wide"><span>Hero description</span><textarea rows={3} maxLength={1200} value={value.heroDescription ?? ""} onChange={(event) => setValue({ ...value, heroDescription: event.target.value })} placeholder="Describe what your company does and the value you deliver." /></label>
        <label><span>Primary button</span><input maxLength={80} value={value.heroPrimary ?? ""} onChange={(event) => setValue({ ...value, heroPrimary: event.target.value })} placeholder="Explore our work" /></label>
        <label><span>Secondary button</span><input maxLength={80} value={value.heroSecondary ?? ""} onChange={(event) => setValue({ ...value, heroSecondary: event.target.value })} placeholder="Talk to our team" /></label>
        <label><span>About section heading</span><input maxLength={180} value={value.aboutTitle ?? ""} onChange={(event) => setValue({ ...value, aboutTitle: event.target.value })} placeholder="Practical engineering for a connected world." /></label>
        <label className="website-editor-wide"><span>About description</span><textarea rows={4} maxLength={2000} value={value.aboutDescription ?? ""} onChange={(event) => setValue({ ...value, aboutDescription: event.target.value })} placeholder="Company introduction, experience, and the work you do." /></label>
        <label><span>Mission</span><textarea rows={3} maxLength={1200} value={value.mission ?? ""} onChange={(event) => setValue({ ...value, mission: event.target.value })} /></label>
        <label><span>Vision</span><textarea rows={3} maxLength={1200} value={value.vision ?? ""} onChange={(event) => setValue({ ...value, vision: event.target.value })} /></label>
        <label><span>Services section heading</span><input maxLength={180} value={value.servicesTitle ?? ""} onChange={(event) => setValue({ ...value, servicesTitle: event.target.value })} placeholder="Engineering services" /></label>
        <label className="website-editor-wide"><span>Services section description</span><textarea rows={3} maxLength={1200} value={value.servicesLead ?? ""} onChange={(event) => setValue({ ...value, servicesLead: event.target.value })} /></label>
        <label><span>Why choose us heading</span><input maxLength={180} value={value.whyTitle ?? ""} onChange={(event) => setValue({ ...value, whyTitle: event.target.value })} /></label>
        <label><span>Our process heading</span><input maxLength={180} value={value.processTitle ?? ""} onChange={(event) => setValue({ ...value, processTitle: event.target.value })} /></label>
        <label><span>Location section heading</span><input maxLength={180} value={value.locationTitle ?? ""} onChange={(event) => setValue({ ...value, locationTitle: event.target.value })} /></label>
        <label><span>Location description</span><textarea rows={3} maxLength={1200} value={value.locationText ?? ""} onChange={(event) => setValue({ ...value, locationText: event.target.value })} /></label>
        <label><span>Call to action heading</span><input maxLength={180} value={value.ctaTitle ?? ""} onChange={(event) => setValue({ ...value, ctaTitle: event.target.value })} /></label>
        <label><span>Call to action description</span><textarea rows={3} maxLength={1200} value={value.ctaText ?? ""} onChange={(event) => setValue({ ...value, ctaText: event.target.value })} /></label>
        <label className="website-editor-wide"><span>Homepage highlights <small>One item per line: title | description</small></span><textarea rows={5} value={itemsText.pillars} onChange={(event) => setItemsText({ ...itemsText, pillars: event.target.value })} placeholder="Practical design | Explain the first company strength" /></label>
        <label className="website-editor-wide"><span>Why choose us items <small>One item per line: title | description</small></span><textarea rows={5} value={itemsText.why} onChange={(event) => setItemsText({ ...itemsText, why: event.target.value })} /></label>
        <label className="website-editor-wide"><span>Project process steps <small>One item per line: title | description</small></span><textarea rows={5} value={itemsText.process} onChange={(event) => setItemsText({ ...itemsText, process: event.target.value })} /></label>
      </div>
      <div className="website-landing-image website-logo-editor">
        <div><strong>Company logo</strong><small>Used in the public website header and footer · PNG, JPEG, or WebP</small></div>
        {value.logoImage ? <div className="website-logo-preview"><Image src={value.logoImage} alt="Mitra company logo preview" fill unoptimized sizes="240px" /><button type="button" onClick={() => setValue({ ...value, logoImage: undefined })} aria-label="Remove company logo"><X /></button></div> : <label className="website-image-upload website-logo-upload"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => upload(event, "logoImage")} disabled={uploading} /><span className="website-image-upload-icon">{uploading ? <Upload className="is-spinning" /> : <ImagePlus />}</span><span><strong>{uploading ? "Uploading…" : "Choose company logo"}</strong><small>Transparent PNG or SVG converted to PNG works best.</small></span></label>}
      </div>
      <div className="website-landing-image">
        <div><strong>Homepage feature image</strong><small>PNG, JPEG, or WebP · up to 10 MB</small></div>
        {value.heroImage ? <div className="website-landing-image-preview"><Image src={value.heroImage} alt="Homepage feature preview" fill unoptimized sizes="400px" /><button type="button" onClick={() => setValue({ ...value, heroImage: undefined })} aria-label="Remove homepage image"><X /></button></div> : <label className="website-image-upload"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => upload(event, "heroImage")} disabled={uploading} /><span className="website-image-upload-icon">{uploading ? <Upload className="is-spinning" /> : <ImagePlus />}</span><span><strong>{uploading ? "Uploading…" : "Choose a hero image"}</strong><small>Choose a sharp wide photograph that represents your work.</small></span></label>}
        {error && <p className="website-upload-error" role="alert">{error}</p>}
      </div>
      <footer className="website-landing-footer"><a href="/" target="_blank" rel="noreferrer">Preview public website ↗</a><Button disabled={saving || uploading}>{saving ? "Saving…" : <><Save /> Save homepage content</>}</Button></footer>
    </form>
  );
}

function itemsToText(items?: WebsiteTextItem[]) {
  return items?.map((item) => `${item.title} | ${item.text}`).join("\n") ?? "";
}

function textToItems(value: string): WebsiteTextItem[] {
  return value.split(/\r?\n/).map((line) => {
    const divider = line.indexOf("|");
    return divider < 0 ? { title: line.trim(), text: "" } : { title: line.slice(0, divider).trim(), text: line.slice(divider + 1).trim() };
  }).filter((item) => item.title || item.text).slice(0, 12);
}
