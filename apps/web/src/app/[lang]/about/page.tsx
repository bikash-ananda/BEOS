import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CtaBand from "@/site/components/CtaBand";
import PageHead from "@/site/components/PageHead";
import Photo from "@/site/components/Photo";
import { PublicTeamShowcase } from "@/components/mitra/public-website-showcases";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "/about", c.about.title, c.about.lead);
}

export default async function AboutPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const base = `/${lang}`;
  return (
    <>
      <PageHead
        homeHref={base}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.nav.about }]}
        title={c.about.title}
        lead={c.about.lead}
      />
      <section className="s-section">
        <div className="s-container s-split">
          <div>
            <h2>{c.about.storyTitle}</h2>
            {c.about.story.map((paragraph) => (
              <p key={paragraph} className="s-lead">
                {paragraph}
              </p>
            ))}
          </div>
          <Photo name="team" className="s-photo" sizes="(min-width: 62rem) 560px, 100vw" />
        </div>
      </section>
      <section className="s-section s-band">
        <div className="s-container">
          <h2>{c.about.valuesTitle}</h2>
          <div className="s-grid s-grid-2" style={{ marginTop: "2rem" }}>
            {c.about.values.map((value) => (
              <div className="s-item" key={value.title}>
                <h3>{value.title}</h3>
                <p>{value.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="s-section">
        <div className="s-container">
          <h2>Meet the people behind the work</h2>
          <p className="s-lead">Engineers, operators, and specialists bring their experience together to deliver practical solutions.</p>
          <PublicTeamShowcase />
        </div>
      </section>
      <section className="s-loc">
        <Photo name="pokhara" sizes="100vw" />
        <div className="s-container">
          <h2>{c.about.locationTitle}</h2>
          <p>{c.about.locationText}</p>
        </div>
      </section>
      <CtaBand
        title={c.home.ctaTitle}
        text={c.home.ctaText}
        href={`${base}/contact`}
        label={c.common.startProject}
      />
    </>
  );
}
