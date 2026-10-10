import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PageHead from "@/site/components/PageHead";
import { getContent } from "@/site/content";
import { IMAGES } from "@/site/images";
import { isSiteLang } from "@/site/languages";
import { pageMetadata } from "@/site/seo";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return {};
  const c = getContent(lang);
  return pageMetadata(lang, "/credits", c.footer.credits, c.meta.description);
}

export default async function CreditsPage({ params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const credited = Object.values(IMAGES).filter(
    (image) => image.photoUrl && image.photographer !== "Placeholder",
  );
  return (
    <>
      <PageHead
        homeHref={`/${lang}`}
        homeLabel={c.nav.home}
        crumbs={[{ label: c.footer.credits }]}
        title={c.footer.credits}
        lead="Photographs are used under the Unsplash License."
      />
      <section className="s-section">
        <div className="s-container">
          <ul className="s-cols">
            {credited.map((image) => (
              <li key={image.photoUrl}>
                <strong>
                  <a href={image.photographerUrl} rel="noopener noreferrer">
                    {image.photographer}
                  </a>
                </strong>
                <span>
                  <a href={image.photoUrl} rel="noopener noreferrer">
                    Unsplash
                  </a>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}