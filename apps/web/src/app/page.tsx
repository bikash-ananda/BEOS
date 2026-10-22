import type { Metadata } from "next";
import SiteRootRedirect from "@/components/site-root-redirect";
import SiteLanguageOption from "@/components/site-language-option";
import { LANG_META, SITE_LANGS } from "@/site/languages";
import { PUBLIC_SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Choose your language | Mitra Engineering",
  description:
    "Choose English, Japanese, Chinese, or another language to explore Mitra Engineering and Technology.",
  metadataBase: PUBLIC_SITE_URL,
  alternates: {
    canonical: "/",
    languages: Object.fromEntries([
      ...SITE_LANGS.map((code) => [LANG_META[code].hreflang, `/${code}`]),
      ["x-default", "/"],
    ]),
  },
};

export default function RootPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col justify-center px-5 py-14 sm:px-8 lg:px-12">
      <SiteRootRedirect />
      <div className="mb-10 flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-2xl bg-[#0b3a3f] text-xl font-black text-[#f2a900] shadow-lg">M</span>
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1c8a8f]">Mitra</p>
          <p className="text-sm text-slate-500">Engineering · Technology · Innovation</p>
        </div>
      </div>
      <div className="max-w-3xl">
        <p className="mb-3 text-xs font-black uppercase tracking-[0.22em] text-[#1c8a8f]">Pokhara, Nepal · Serving clients worldwide</p>
        <h1 className="text-4xl font-black leading-tight tracking-tight text-[#102b35] sm:text-6xl">Choose your language</h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-600">Select the language you want to use. Your choice will be remembered on this device.</p>
      </div>
      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SITE_LANGS.map((code) => (
          <li key={code}>
            <SiteLanguageOption language={code} direction={LANG_META[code].dir}>
              <span>
                <span className="block text-lg font-bold text-[#102b35]">{LANG_META[code].native}</span>
                <span className="mt-0.5 block text-sm text-slate-500">{LANG_META[code].english}</span>
              </span>
            </SiteLanguageOption>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-sm text-slate-500">You can change the language at any time from the website menu.</p>
    </main>
  );
}
