"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { SiteLang } from "@/site/languages";

export default function SiteLanguageOption({
  language,
  direction,
  children,
}: {
  language: SiteLang;
  direction: "ltr" | "rtl";
  children: ReactNode;
}) {
  return (
    <Link
      href={`/${language}`}
      lang={language}
      dir={direction}
      onClick={() => {
        try {
          window.localStorage.setItem("site-lang", language);
        } catch {
          // Navigation still works when storage is unavailable.
        }
      }}
      className="group flex min-h-20 items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#1c8a8f] hover:shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1c8a8f]"
    >
      {children}
      <span aria-hidden="true" className="text-xl text-[#1c8a8f] transition group-hover:translate-x-1">→</span>
    </Link>
  );
}
