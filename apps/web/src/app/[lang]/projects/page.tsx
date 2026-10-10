import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CtaBand from "@/site/components/CtaBand";
import PageHead from "@/site/components/PageHead";
import Photo from "@/site/components/Photo";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "/projects", c.projects.title, c.projects.lead);
}

export default async function ProjectsPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const base = `/${lang}`;
  return (
    <>
      <PageHead
        homeHref={base}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.nav.projects }]}
        title={c.projects.title}
        lead={c.projects.lead}
      />
      <section className="s-section">
        <div className="s-container s-split">
          <div>
            <h2>{c.projects.emptyTitle}</h2>
            <p className="s-lead">{c.projects.emptyText}</p>
          </div>
          <Photo name="workshop" className="s-photo" sizes="(min-width: 62rem) 560px, 100vw" />
        </div>
      </section>
      <CtaBand
        title={c.home.ctaTitle}
        text={c.home.ctaText}
        href={`${base}/contact`}
        label={c.common.talkToEngineer}
      />
    </>
  );
}