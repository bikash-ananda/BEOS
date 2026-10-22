import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PUBLIC_SITE_URL } from "@/lib/site";
import Photo from "@/site/components/Photo";
import { getContent } from "@/site/content";
import type { ImageKey } from "@/site/images";
import { isSiteLang, SITE_LANGS } from "@/site/languages";
import { COMPANY } from "@/site/config";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

const SERVICE_IMAGE: Record<string, ImageKey> = {
  electrical: "electrical",
  electronics: "electronics",
  iot: "iot",
  mechanical: "mechanical",
  civil: "civil",
  architecture: "architecture",
  research: "research",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(
    lang,
    "",
    `${c.meta.siteName} - ${c.meta.tagline}`,
    c.meta.description,
  );
}

export default async function HomePage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const base = `/${lang}`;

  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: c.meta.siteName,
    url: new URL(base, PUBLIC_SITE_URL).toString(),
    description: c.meta.description,
    email: COMPANY.email,
    telephone: COMPANY.phone,
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: COMPANY.phone,
        email: COMPANY.email,
        contactType: "customer support",
        availableLanguage: SITE_LANGS,
      },
      {
        "@type": "ContactPoint",
        email: COMPANY.emails[1],
        contactType: "general enquiries",
        availableLanguage: SITE_LANGS,
      },
    ],
    areaServed: ["Nepal", "Japan", "China", "Europe", "Worldwide"],
    address: {
      "@type": "PostalAddress",
      addressLocality: "Pokhara",
      addressCountry: "NP",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organization).replace(/</g, "\\u003c"),
        }}
      />

      <section className="s-hero">
        <Photo name="hero" className="s-hero-photo" priority sizes="100vw" />
        <div className="s-container s-hero-inner">
          <div className="s-hero-copy">
            <h1>{c.home.title}</h1>
            <p className="s-lead">{c.home.lead}</p>
            <div className="s-actions">
              <Link className="s-btn s-btn-primary" href={`${base}/contact`}>
                {c.common.talkToEngineer}
              </Link>
              <Link className="s-btn s-btn-light" href={`${base}/services`}>
                {c.common.viewAllServices}
              </Link>
            </div>
          </div>
        </div>
        <div className="s-hero-art" aria-hidden="true">
          <div className="s-hero-orbit s-hero-orbit-one" />
          <div className="s-hero-orbit s-hero-orbit-two" />
          <div className="s-hero-cube"><i /><i /><i /><i /><i /><i /></div>
          <span className="s-hero-spark s-hero-spark-one" />
          <span className="s-hero-spark s-hero-spark-two" />
        </div>
      </section>

      <section className="s-section">
        <div className="s-container s-grid s-grid-3">
          {c.home.pillars.map((pillar) => (
            <div className="s-item" key={pillar.title}>
              <h3>{pillar.title}</h3>
              <p>{pillar.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="s-section s-band">
        <div className="s-container">
          <h2>{c.home.servicesTitle}</h2>
          <p className="s-lead">{c.home.servicesLead}</p>
          <ul className="s-rows">
            {c.services.items.map((item) => (
              <li key={item.slug}>
                <Link className="s-row" href={`${base}/services/${item.slug}`}>
                  <Photo
                    name={SERVICE_IMAGE[item.slug] ?? "workshop"}
                    className="s-row-thumb"
                    sizes="(min-width: 48rem) 13rem, 100vw"
                  />
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.summary}</p>
                  </div>
                  <span className="s-row-go">{c.common.learnMore}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="s-section s-dark">
        <div className="s-container s-split">
          <div>
            <h2>{c.home.globalTitle}</h2>
            <p className="s-lead">{c.home.globalText}</p>
            <div className="s-actions">
              <Link
                className="s-btn s-btn-primary"
                href={`${base}/global-services`}
              >
                {c.common.learnMore}
              </Link>
            </div>
          </div>
          <Photo
            name="global"
            className="s-photo"
            sizes="(min-width: 62rem) 560px, 100vw"
          />
        </div>
      </section>

      <section className="s-section">
        <div className="s-container">
          <h2>{c.home.whyTitle}</h2>
          <div className="s-grid s-grid-2" style={{ marginTop: "2rem" }}>
            {c.home.why.map((item) => (
              <div className="s-item" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="s-section s-band">
        <div className="s-container">
          <h2>{c.home.processTitle}</h2>
          <ol className="s-process" style={{ marginTop: "2rem" }}>
            {c.home.process.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="s-loc">
        <Photo name="pokhara" sizes="100vw" />
        <div className="s-container">
          <h2>{c.about.locationTitle}</h2>
          <p>{c.about.locationText}</p>
        </div>
      </section>

      <section className="s-cta">
        <div className="s-container">
          <div>
            <h2>{c.home.ctaTitle}</h2>
            <p>{c.home.ctaText}</p>
          </div>
          <Link className="s-btn" href={`${base}/contact`}>
            {c.common.startProject}
          </Link>
        </div>
      </section>
    </>
  );
}
