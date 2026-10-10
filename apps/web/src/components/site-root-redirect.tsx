"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DEFAULT_LANG, SITE_LANGS, isSiteLang } from "@/site/languages";

export default function SiteRootRedirect() {
  const router = useRouter();
  useEffect(() => {
    let target: string = DEFAULT_LANG;
    try {
      const stored = window.localStorage.getItem("site-lang");
      if (stored && isSiteLang(stored)) target = stored;
      else {
        const preferred = (navigator.languages ?? [navigator.language])
          .map((value) => value.toLowerCase().split("-")[0])
          .find((value) => isSiteLang(value));
        if (preferred) target = preferred;
      }
    } catch {
      // keep default language
    }
    router.replace(`/${target}`);
  }, [router]);
  return (
    <noscript>
      {SITE_LANGS.map((code) => (
        <a key={code} href={`/${code}/`}>
          {code}{" "}
        </a>
      ))}
    </noscript>
  );
}