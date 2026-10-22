import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CtaBand from "@/site/components/CtaBand";
import PageHead from "@/site/components/PageHead";
import Photo from "@/site/components/Photo";
import { getContent } from "@/site/content";
import { en } from "@/site/content/en";
import { SITE_LANGS, isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";
import { SERVICE_IMAGES } from "@/site/service-images";

type Props = { params: Promise<{ lang: string; slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return SITE_LANGS.flatMap((lang) =>
    en.services.items.map((item) => ({ lang, slug: item.slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isSiteLang(lang)) return {};
  const item = getContent(lang).services.items.find((s) => s.slug === slug);
  if (!item) return {};
  return pageMetadata(lang, `/services/${slug}`, item.title, item.summary);
}

export default async function ServicePage({ params }: Props) {
  const { lang, slug } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const item = c.services.items.find((s) => s.slug === slug);
  if (!item) notFound();
  const base = `/${lang}`;
  const others = c.services.items.filter((s) => s.slug !== slug);

  return (
    <>
      <PageHead
        homeHref={base}
        homeLabel={c.nav.home}
        crumbs={[
          { href: `${base}/services`, label: c.nav.services },
          { label: item.title },
        ]}
        title={item.title}
        lead={item.summary}
      />
      <section className="s-section">
        <div className="s-container s-split">
          <div>
            <h2>{c.common.capabilitiesTitle}</h2>
            <ul className="s-checks">
              {item.capabilities.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
          <Photo
            name={SERVICE_IMAGES[item.slug] ?? "workshop"}
            className="s-photo"
            sizes="(min-width: 62rem) 560px, 100vw"
          />
        </div>
      </section>
      <section className="s-section s-dark">
        <div className="s-container s-split">
          <h2>{c.common.deliverablesTitle}</h2>
          <ul className="s-checks">
            {item.deliverables.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      </section>
      <section className="s-section">
        <div className="s-container">
          <h2>{c.services.title}</h2>
          <ul className="s-cols">
            {others.map((other) => (
              <li key={other.slug}>
                <Link href={`${base}/services/${other.slug}`}>
                  <strong>{other.title}</strong>
                  <span>{other.summary}</span>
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
        label={c.common.talkToEngineer}
      />
    </>
  );
}
