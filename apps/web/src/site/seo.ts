import type { Metadata } from "next";
import { PUBLIC_SITE_URL } from "@/lib/site";
import { DEFAULT_LANG, LANG_META, SITE_LANGS, type SiteLang } from "./languages";

export function pageMetadata(
  lang: SiteLang,
  path: string,
  title: string,
  description: string,
): Metadata {
  const languages: Record<string, string> = {};
  for (const code of SITE_LANGS) {
    languages[LANG_META[code].hreflang] = `/${code}${path}`;
  }
  languages["x-default"] = `/${DEFAULT_LANG}${path}`;
  const canonical = `/${lang}${path}`;
  const image = new URL("/opengraph-image", PUBLIC_SITE_URL).toString();
  return {
    title,
    description,
    alternates: { canonical, languages },
    openGraph: {
      title,
      description,
      type: "website",
      locale: LANG_META[lang].ogLocale,
      url: canonical,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [{ url: image, alt: title }],
    },
  };
}

