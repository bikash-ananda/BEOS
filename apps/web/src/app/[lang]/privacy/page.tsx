import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHead from "@/site/components/PageHead";
import { getContent } from "@/site/content";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "/privacy", c.legal.privacyTitle, c.meta.description);
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  return (
    <>
      <PageHead
        homeHref={`/${lang}`}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.legal.privacyTitle }]}
        title={c.legal.privacyTitle}
      />
      <section className="s-section">
        <div className="s-container s-prose">
          {c.legal.privacySections.map((section) => (
            <div key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}