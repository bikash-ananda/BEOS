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
  return pageMetadata(lang, "/global-services", c.global.title, c.global.lead);
}

export default async function GlobalServicesPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const base = `/${lang}`;
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.global.faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faq).replace(/</g, "\\u003c"),
        }}
      />
      <PageHead
        homeHref={base}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.nav.global }]}
        title={c.global.title}
        lead={c.global.lead}
      />

      <section className="s-section">
        <div className="s-container s-split">
          <div>
            <h2>{c.global.modelsTitle}</h2>
            <dl className="s-defs s-light-defs">
              {c.global.models.map((model) => (
                <div key={model.title}>
                  <dt>{model.title}</dt>
                  <dd>{model.text}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Photo name="global" className="s-photo" sizes="(min-width: 62rem) 560px, 100vw" />
        </div>
      </section>

      <section className="s-section s-band">
        <div className="s-container s-split">
          <h2>{c.global.whatTitle}</h2>
          <ul className="s-checks">
            {c.global.what.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="s-section s-dark">
        <div className="s-container s-split">
          <div>
            <h2>{c.global.hoursTitle}</h2>
            <p className="s-lead">{c.global.hoursText}</p>
          </div>
          <div>
            <h2>{c.global.securityTitle}</h2>
            <p className="s-lead">{c.global.securityText}</p>
          </div>
        </div>
      </section>

      <section className="s-section">
        <div className="s-container s-prose s-faq">
          <h2>{c.global.faqTitle}</h2>
          {c.global.faq.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <CtaBand
        title={c.global.ctaTitle}
        text={c.global.ctaText}
        href={`${base}/contact`}
        label={c.common.talkToEngineer}
      />
    </>
  );
}