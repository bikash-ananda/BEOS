import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CtaBand from "@/site/components/CtaBand";
import PageHead from "@/site/components/PageHead";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "/industries", c.industries.title, c.industries.lead);
}

export default async function IndustriesPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const base = `/${lang}`;
  return (
    <>
      <PageHead
        homeHref={base}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.nav.industries }]}
        title={c.industries.title}
        lead={c.industries.lead}
      />
      <section className="s-section">
        <div className="s-container">
          <ul className="s-cols">
            {c.industries.items.map((item) => (
              <li key={item.title}>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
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