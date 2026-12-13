import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Figtree,
  Noto_Sans_Arabic,
  Noto_Sans_Devanagari,
} from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PUBLIC_SITE_URL } from "@/lib/site";
import SiteFooter from "@/site/components/SiteFooter";
import SiteHeader from "@/site/components/SiteHeader";
import SiteTimeTheme from "@/site/components/SiteTimeTheme";
import MitraChat from "@/components/mitra/MitraChat";
import { PublicLanguageProvider } from "@/components/mitra/PublicLanguageProvider";
import { getContent } from "@/site/content";
import { LANG_META, SITE_LANGS, isSiteLang } from "@/site/languages";
import "./site.css";
import "@/styles/store.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--f-display",
  display: "swap",
});
const body = Figtree({
  subsets: ["latin"],
  variable: "--f-body",
  display: "swap",
});
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--f-deva",
  display: "swap",
  preload: false,
});
const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--f-arab",
  display: "swap",
  preload: false,
});

const fontClasses = [
  display.variable,
  body.variable,
  devanagari.variable,
  arabic.variable,
].join(" ");

export const dynamicParams = false;

export function generateStaticParams() {
  return SITE_LANGS.map((lang) => ({ lang }));
}

type LayoutProps = { children: ReactNode; params: Promise<{ lang: string }> };

export async function generateMetadata({
  params,
}: Pick<LayoutProps, "params">): Promise<Metadata> {
  const { lang } = await params;
  const base = { metadataBase: new URL(PUBLIC_SITE_URL.toString()) };
  if (!isSiteLang(lang)) return base;
  const c = getContent(lang);
  return {
    ...base,
    title: {
      default: `${c.meta.siteName} - ${c.meta.tagline}`,
      template: `%s | ${c.meta.siteName}`,
    },
    description: c.meta.description,
  };
}

export default async function LangLayout({ children, params }: LayoutProps) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const c = getContent(lang);
  const base = `/${lang}`;

  const nav = [
    { href: `${base}/store`, label: "Products" },
    { href: `${base}/services`, label: c.nav.services },
    { href: `${base}/global-services`, label: c.nav.global },
    { href: `${base}/industries`, label: c.nav.industries },
    { href: `${base}/projects`, label: c.nav.projects },
    { href: `${base}/team`, label: c.nav.team },
    { href: `${base}/about`, label: c.nav.about },
    { href: `${base}/contact`, label: c.nav.contact },
  ];

  return (
    <div
      className={`site ${fontClasses}`}
      lang={lang}
      dir={LANG_META[lang].dir}
    >
      <a className="s-skip" href="#content">
        {c.common.skipToContent}
      </a>
      <SiteHeader
        lang={lang}
        nav={nav}
        cta={{ href: `${base}/contact`, label: c.nav.contact }}
        labels={{
          menu: c.common.menu,
          closeMenu: c.common.closeMenu,
          language: c.common.language,
        }}
      />
      <SiteTimeTheme />
      <main id="content">{children}</main>
      <SiteFooter lang={lang} c={c} />
      <PublicLanguageProvider initialLanguage={lang}>
        <MitraChat />
      </PublicLanguageProvider>
    </div>
  );
}
