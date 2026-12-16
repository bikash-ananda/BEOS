import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Bricolage_Grotesque, Figtree, Noto_Sans_Devanagari } from "next/font/google";
import { StoreCheckoutCartLink, StoreQuoteCartLink } from "@/components/storefront/store-cart";
import { LANG_META, SITE_LANGS, isSiteLang } from "@/site/languages";
import "./shop.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--shop-display", display: "swap" });
const body = Figtree({ subsets: ["latin"], variable: "--shop-body", display: "swap" });
const devanagari = Noto_Sans_Devanagari({ subsets: ["devanagari"], variable: "--shop-deva", display: "swap", preload: false });

export const dynamicParams = false;

export function generateStaticParams() {
  return SITE_LANGS.map((lang) => ({ lang }));
}

type Props = { children: ReactNode; params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { lang } = await params;
  if (!isSiteLang(lang)) return { robots: { index: false, follow: false } };
  const title = lang === "ne" ? "मित्रा इलेक्ट्रोनिक्स स्टोर" : "MITRA Electronics Store";
  return {
    metadataBase: new URL("https://shop.mitrasolution.com.np"),
    title: { default: title, template: `%s | ${title}` },
    description: lang === "ne"
      ? "इलेक्ट्रोनिक कम्पोनेन्ट, उपकरण र इन्जिनियरिङ उत्पादनहरूको आधिकारिक स्टोर।"
      : "Shop electronic components, devices and engineering products from MITRA Electronics.",
    alternates: {
      canonical: `/${lang}/store`,
      languages: {
        en: "/en/store",
        ne: "/ne/store",
        "x-default": "/en/store",
      },
    },
  };
}

export default async function ShopLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!isSiteLang(lang)) notFound();
  const ne = lang === "ne";
  return (
    <div className={`shop-host-shell ${display.variable} ${body.variable} ${devanagari.variable}`} lang={lang} dir={LANG_META[lang].dir}>
      <a className="shop-skip" href="#shop-content">{ne ? "मुख्य सामग्रीमा जानुहोस्" : "Skip to content"}</a>
      <header className="shop-host-header">
        <a className="shop-host-brand" href={`https://mitrasolution.com.np/${lang}`} aria-label="MITRA Electronics">
          <span className="shop-host-mark">M</span>
          <span><strong>MITRA</strong><small>Electronics Store</small></span>
        </a>
        <nav aria-label={ne ? "स्टोर नेभिगेसन" : "Store navigation"}>
          <a href={`/${lang}/store`}>{ne ? "उत्पादन" : "Products"}</a>
          <StoreQuoteCartLink lang={lang} />
          <StoreCheckoutCartLink lang={lang} />
          <a href={`https://mitrasolution.com.np/${lang}`}>{ne ? "कम्पनी वेबसाइट" : "Company site"}</a>
          <a className="shop-host-staff" href="https://admin.mitrasolution.com.np/login">{ne ? "कर्मचारी लगइन" : "Staff login"}</a>
          <a href={ne ? "/en/store" : "/ne/store"} lang={ne ? "en" : "ne"}>{ne ? "English" : "नेपाली"}</a>
        </nav>
      </header>
      <main id="shop-content">{children}</main>
      <footer className="shop-host-footer">
        <span>© {new Date().getFullYear()} MITRA Electronics · Bikash Engineering Pvt. Ltd.</span>
        <a href={`https://mitrasolution.com.np/${lang}/contact`}>{ne ? "सम्पर्क" : "Contact"}</a>
      </footer>
    </div>
  );
}
