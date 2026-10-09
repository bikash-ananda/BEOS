import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "", `${c.meta.siteName} — ${c.meta.tagline}`, c.meta.description);
}

export default async function HomePage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  return (
    <section className="s-container s-section">
      <h1>{c.home.title}</h1>
      <p className="s-lead">{c.home.lead}</p>
    </section>
  );
}