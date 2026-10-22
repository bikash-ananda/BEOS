import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ContactForm from "@/site/components/ContactForm";
import PageHead from "@/site/components/PageHead";
import { COMPANY } from "@/site/config";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "/contact", c.contact.title, c.contact.lead);
}

export default async function ContactPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  return (
    <>
      <PageHead
        homeHref={`/${lang}`}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.nav.contact }]}
        title={c.contact.title}
        lead={c.contact.lead}
      />
      <section className="s-section">
        <div className="s-container s-split" style={{ alignItems: "start" }}>
          <ContactForm copy={c.contact.form} lang={lang} />
          <div>
            <h2>{c.contact.directTitle}</h2>
            <dl className="s-defs s-light-defs">
              <div>
                <dt>{c.contact.locationLabel}</dt>
                <dd>{c.contact.locationValue}</dd>
              </div>
              <div>
                <dt>{c.contact.timezoneLabel}</dt>
                <dd>{c.contact.timezoneValue}</dd>
              </div>
              {COMPANY.emails.map((email) => (
                <div key={email}>
                  <dt>{c.contact.emailLabel}</dt>
                  <dd dir="ltr"><a href={`mailto:${email}`}>{email}</a></dd>
                </div>
              ))}
              <div>
                <dt>{c.contact.phoneLabel}</dt>
                <dd dir="ltr"><a href={`tel:${COMPANY.phone}`}>{COMPANY.phone}</a></dd>
              </div>
              <div>
                <dt>WhatsApp</dt>
                <dd><a href={`https://wa.me/${COMPANY.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" dir="ltr">{COMPANY.whatsapp}</a></dd>
              </div>
            </dl>
            <p className="s-muted-note" style={{ marginTop: "1.25rem" }}>
              {c.contact.responseNote}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
