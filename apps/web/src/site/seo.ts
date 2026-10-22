import type { Metadata } from "next";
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
  languages["x-default"] = path ? `/${DEFAULT_LANG}${path}` : "/";
  return {
    title,
    description,
    alternates: { canonical: `/${lang}${path}`, languages },
    openGraph: {
      title,
      description,
      type: "website",
      locale: LANG_META[lang].ogLocale,
      url: `/${lang}${path}`,
    },
  };
}
