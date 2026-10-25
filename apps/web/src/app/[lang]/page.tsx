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
import { WebsiteLandingProvider, WebsiteLandingHeroImage, WebsiteLandingText, WebsiteMissionVision, WebsiteLandingCards, WebsiteLandingProcess } from "@/components/public/website-landing";

type Props = { params: Promise<{ lang: string }> };

const SERVICE_IMAGE: Record<string, ImageKey> = {
  electrical: "electrical",
  electronics: "electronics",
  iot: "iot",
  mechanical: "mechanical",
  civil: "civil",
  architecture: "architecture",
  research: "research",
  "software-it": "iot",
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
    <WebsiteLandingProvider>
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organization).replace(/</g, "\\u003c"),
        }}
      />

      <section className="s-hero">
        <Photo name="hero" className="s-hero-photo" priority sizes="100vw" />
        <WebsiteLandingHeroImage />
        <div className="s-container s-hero-inner">
          <div className="s-hero-copy">
            <WebsiteLandingText field="heroEyebrow" className="s-hero-eyebrow" />
            <h1><WebsiteLandingText field="heroTitle" fallback={c.home.title} /></h1>
            <p className="s-lead"><WebsiteLandingText field="heroDescription" fallback={c.home.lead} /></p>
            <div className="s-actions">
              <Link className="s-btn s-btn-primary" href={`${base}/contact`}>
                <WebsiteLandingText field="heroPrimary" fallback={c.common.talkToEngineer} />
              </Link>
              <Link className="s-btn s-btn-light" href={`${base}/services`}>
                <WebsiteLandingText field="heroSecondary" fallback={c.common.viewAllServices} />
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
        <div className="s-container">
          <WebsiteLandingCards field="pillars" fallback={c.home.pillars} className="s-grid s-grid-3" />
        </div>
      </section>

      <section className="s-section s-band">
        <div className="s-container">
          <h2><WebsiteLandingText field="servicesTitle" fallback={c.home.servicesTitle} /></h2>
          <p className="s-lead"><WebsiteLandingText field="servicesLead" fallback={c.home.servicesLead} /></p>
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
          <h2><WebsiteLandingText field="aboutTitle" fallback={c.home.globalTitle} /></h2>
            <p className="s-lead"><WebsiteLandingText field="aboutDescription" fallback={c.home.globalText} /></p>
            <WebsiteMissionVision />
            <div className="s-actions">
              <Link
                className="s-btn s-btn-primary"
                href={`${base}/global-services`}
              >
                {c.common.learnMore}
              </Link>
            </div>
          </div>
          <Photo name="global" className="s-photo" sizes="(min-width: 62rem) 560px, 100vw" />
        </div>
      </section>

      <section className="s-section">
        <div className="s-container">
          <h2><WebsiteLandingText field="whyTitle" fallback={c.home.whyTitle} /></h2>
          <WebsiteLandingCards field="why" fallback={c.home.why} className="s-grid s-grid-2 s-managed-why" />
        </div>
      </section>

      <section className="s-section s-band">
        <div className="s-container">
          <h2><WebsiteLandingText field="processTitle" fallback={c.home.processTitle} /></h2>
          <WebsiteLandingProcess fallback={c.home.process} className="s-process s-managed-process" />
        </div>
      </section>

      <section className="s-loc">
        <Photo name="pokhara" sizes="100vw" />
        <div className="s-container">
          <h2><WebsiteLandingText field="locationTitle" fallback={c.about.locationTitle} /></h2>
          <p><WebsiteLandingText field="locationText" fallback={c.about.locationText} /></p>
        </div>
      </section>

      <section className="s-cta">
        <div className="s-container">
          <div>
            <h2><WebsiteLandingText field="ctaTitle" fallback={c.home.ctaTitle} /></h2>
            <p><WebsiteLandingText field="ctaText" fallback={c.home.ctaText} /></p>
          </div>
          <Link className="s-btn" href={`${base}/contact`}>
            {c.common.startProject}
          </Link>
        </div>
      </section>
    </>
    </WebsiteLandingProvider>
  );
}

