export const SITE_LANGS = ["en", "ne", "hi", "ar", "zh", "de"] as const;
export type SiteLang = (typeof SITE_LANGS)[number];
export const DEFAULT_LANG: SiteLang = "en";

export const LANG_META: Record<
  SiteLang,
  { native: string; english: string; dir: "ltr" | "rtl"; hreflang: string; ogLocale: string }
> = {
  en: { native: "English", english: "English", dir: "ltr", hreflang: "en", ogLocale: "en_US" },
  ne: { native: "नेपाली", english: "Nepali", dir: "ltr", hreflang: "ne", ogLocale: "ne_NP" },
  hi: { native: "हिन्दी", english: "Hindi", dir: "ltr", hreflang: "hi", ogLocale: "hi_IN" },
  ar: { native: "العربية", english: "Arabic", dir: "rtl", hreflang: "ar", ogLocale: "ar_AE" },
  zh: { native: "中文", english: "Chinese", dir: "ltr", hreflang: "zh-Hans", ogLocale: "zh_CN" },
  de: { native: "Deutsch", english: "German", dir: "ltr", hreflang: "de", ogLocale: "de_DE" },
};

export function isSiteLang(value: string): value is SiteLang {
  return (SITE_LANGS as readonly string[]).includes(value);
}