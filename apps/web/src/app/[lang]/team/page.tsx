import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CtaBand from "@/site/components/CtaBand";
import PageHead from "@/site/components/PageHead";
import { PublicTeamShowcase } from "@/components/mitra/public-website-showcases";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const copy = getContent(lang);
  return pageMetadata(lang, "/team", copy.team.title, copy.team.description);
}

export default async function TeamPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const copy = getContent(lang);
  const base = `/${lang}`;

  return (
    <>
      <PageHead
        homeHref={base}
        homeLabel={copy.nav.home}
        crumbs={[{ label: copy.nav.team }]}
        title={copy.team.title}
        lead={copy.team.description}
      />
      <section className="s-section">
        <div className="s-container">
          <PublicTeamShowcase />
        </div>
      </section>
      <CtaBand
        title={copy.home.ctaTitle}
        text={copy.home.ctaText}
        href={`${base}/contact`}
        label={copy.common.talkToEngineer}
      />
    </>
  );
}
