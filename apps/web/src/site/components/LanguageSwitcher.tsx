"use client";

import { usePathname, useRouter } from "next/navigation";
import { LANG_META, SITE_LANGS, isSiteLang, type SiteLang } from "../languages";

export default function LanguageSwitcher({
  lang,
  label,
}: {
  lang: SiteLang;
  label: string;
}) {
  const router = useRouter();
  const pathname = usePathname();

  function change(next: string) {
    if (!isSiteLang(next)) return;
    const rest = pathname.split("/").filter(Boolean).slice(1).join("/");
    try {
      window.localStorage.setItem("site-lang", next);
    } catch {
      // storage can be unavailable (private mode); switching still works
    }
    router.push(`/${next}${rest ? `/${rest}` : ""}`);
  }

  return (
    <label className="s-lang">
      <span className="s-sr">{label}</span>
      <select value={lang} onChange={(event) => change(event.target.value)}>
        {SITE_LANGS.map((code) => (
          <option key={code} value={code} lang={code}>
            {LANG_META[code].native}
          </option>
        ))}
      </select>
    </label>
  );
}