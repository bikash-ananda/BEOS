export const SITE_LANGS = [
  "en",
  "ne",
  "hi",
  "ar",
  "zh",
  "ja",
  "ko",
  "ru",
  "de",
  "fr",
  "es",
  "it",
  "pt",
] as const;

export type SiteLang = (typeof SITE_LANGS)[number];
export const DEFAULT_LANG: SiteLang = "en";

export const LANG_META: Record<
  SiteLang,
  {
    native: string;
    english: string;
    dir: "ltr" | "rtl";
    hreflang: string;
    ogLocale: string;
  }
> = {
  en: { native: "English", english: "English", dir: "ltr", hreflang: "en", ogLocale: "en_US" },
  ne: { native: "नेपाली", english: "Nepali", dir: "ltr", hreflang: "ne", ogLocale: "ne_NP" },
  hi: { native: "हिन्दी", english: "Hindi", dir: "ltr", hreflang: "hi", ogLocale: "hi_IN" },
  ar: { native: "العربية", english: "Arabic", dir: "rtl", hreflang: "ar", ogLocale: "ar_SA" },
  zh: { native: "中文", english: "Chinese (Simplified)", dir: "ltr", hreflang: "zh-Hans", ogLocale: "zh_CN" },
  ja: { native: "日本語", english: "Japanese", dir: "ltr", hreflang: "ja", ogLocale: "ja_JP" },
  ko: { native: "한국어", english: "Korean", dir: "ltr", hreflang: "ko", ogLocale: "ko_KR" },
  ru: { native: "Русский", english: "Russian", dir: "ltr", hreflang: "ru", ogLocale: "ru_RU" },
  de: { native: "Deutsch", english: "German", dir: "ltr", hreflang: "de", ogLocale: "de_DE" },
  fr: { native: "Français", english: "French", dir: "ltr", hreflang: "fr", ogLocale: "fr_FR" },
  es: { native: "Español", english: "Spanish", dir: "ltr", hreflang: "es", ogLocale: "es_ES" },
  it: { native: "Italiano", english: "Italian", dir: "ltr", hreflang: "it", ogLocale: "it_IT" },
  pt: { native: "Português", english: "Portuguese", dir: "ltr", hreflang: "pt", ogLocale: "pt_BR" },
};

export function isSiteLang(value: string): value is SiteLang {
  return (SITE_LANGS as readonly string[]).includes(value);
}
