import { DEFAULT_LANG, type SiteLang } from "../languages";
import { ar } from "./ar";
import { de } from "./de";
import { en } from "./en";
import { hi } from "./hi";
import { ne } from "./ne";
import type { DeepPartial, SiteContent } from "./types";
import { zh } from "./zh";

const TRANSLATIONS: Record<SiteLang, DeepPartial<SiteContent>> = {
  en: {},
  ne,
  hi,
  ar,
  zh,
  de,
};

function merge<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(over)) return base;
    return base.map((item, index) => merge(item, over[index])) as unknown as T;
  }
  if (typeof base === "object" && base !== null) {
    const source = over as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(base)) {
      result[key] = merge((base as Record<string, unknown>)[key], source[key]);
    }
    return result as T;
  }
  return (typeof over === typeof base ? over : base) as T;
}

const cache = new Map<SiteLang, SiteContent>();

export function getContent(lang: SiteLang): SiteContent {
  const cached = cache.get(lang);
  if (cached) return cached;
  const value =
    lang === DEFAULT_LANG ? en : merge<SiteContent>(en, TRANSLATIONS[lang]);
  cache.set(lang, value);
  return value;
}

export type { SiteContent };