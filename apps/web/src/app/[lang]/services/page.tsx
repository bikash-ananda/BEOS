import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CtaBand from "@/site/components/CtaBand";
import PageHead from "@/site/components/PageHead";
import Photo from "@/site/components/Photo";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";
import { SERVICE_IMAGES } from "@/site/service-images";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "/services", c.services.title, c.services.lead);
}

export default async function ServicesPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const base = `/${lang}`;
  return (
    <>
      <PageHead
        homeHref={base}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.nav.services }]}
        title={c.services.title}
        lead={c.services.lead}
      />
      <section className="s-section">
        <div className="s-container">
          <ul className="s-rows">
            {c.services.items.map((item) => (
              <li key={item.slug}>
                <Link className="s-row" href={`${base}/services/${item.slug}`}>
                  <Photo
                    name={SERVICE_IMAGES[item.slug] ?? "workshop"}
                    className="s-row-thumb"
                    sizes="(min-width: 48rem) 13rem, 100vw"
                  />
                  <div>
                    <h2 style={{ fontSize: "clamp(1.5rem,3vw,2.3rem)" }}>{item.title}</h2>
                    <p>{item.summary}</p>
                  </div>
                  <span className="s-row-go">{c.common.learnMore}</span>
                </Link>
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