"use client";

import Image from "next/image";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { WebsiteContentData, WebsiteLandingContent, WebsiteTextItem } from "@/lib/public-content";

const LandingContext = createContext<WebsiteLandingContent>({});

export function WebsiteLandingProvider({ children }: { children: ReactNode }) {
  const [landing, setLanding] = useState<WebsiteLandingContent>({});
  useEffect(() => {
    let active = true;
    fetch("/api/v1/website/content", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Landing content is unavailable");
        return response.json() as Promise<WebsiteContentData>;
      })
      .then((content) => { if (active && content.initialized) setLanding(content.landing ?? {}); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  return <LandingContext.Provider value={landing}>{children}</LandingContext.Provider>;
}

export function WebsiteLandingText({
  field,
  fallback,
  className,
}: {
  field: keyof WebsiteLandingContent;
  fallback?: string;
  className?: string;
}) {
  const landing = useContext(LandingContext);
  const value = landing[field];
  if (typeof value !== "string" || !value.trim()) return fallback ? <>{fallback}</> : null;
  return <span className={className}>{value}</span>;
}

export function WebsiteLandingHeroImage() {
  const landing = useContext(LandingContext);
  if (!landing.heroImage) return null;
  return <Image src={landing.heroImage} alt="" fill unoptimized priority sizes="100vw" className="s-managed-hero-photo" />;
}

export function WebsiteMissionVision() {
  const landing = useContext(LandingContext);
  if (!landing.mission && !landing.vision) return null;
  return (
    <div className="s-managed-mission">
      {landing.mission && <article><h3>Our mission</h3><p>{landing.mission}</p></article>}
      {landing.vision && <article><h3>Our vision</h3><p>{landing.vision}</p></article>}
    </div>
  );
}

export function WebsiteLandingCards({ field, fallback, className }: { field: "pillars" | "why"; fallback: WebsiteTextItem[]; className: string }) {
  const landing = useContext(LandingContext);
  const items = landing[field] ?? fallback;
  return <div className={className}>{items.map((item, index) => <div className="s-item" key={`${field}-${index}`}><h3>{item.title}</h3><p>{item.text}</p></div>)}</div>;
}

export function WebsiteLandingProcess({ fallback, className }: { fallback: WebsiteTextItem[]; className: string }) {
  const landing = useContext(LandingContext);
  const items = landing.process ?? fallback;
  return <ol className={className}>{items.map((item, index) => <li key={`process-${index}`}><h3>{item.title}</h3><p>{item.text}</p></li>)}</ol>;
}
