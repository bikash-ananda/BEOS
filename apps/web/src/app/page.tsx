import type { Metadata } from "next";
import Link from "next/link";
import SiteRootRedirect from "@/components/site-root-redirect";
import { LANG_META, SITE_LANGS } from "@/site/languages";

export const metadata: Metadata = {
  title: "Bikash Engineering",
  alternates: { canonical: "/en" },
};

export default function RootPage() {
  return (
    <main style={{ padding: "3rem 1.5rem", fontFamily: "system-ui, sans-serif" }}>
      <SiteRootRedirect />
      <h1>Bikash Engineering</h1>
      <ul style={{ display: "flex", gap: "1rem", flexWrap: "wrap", listStyle: "none", padding: 0 }}>
        {SITE_LANGS.map((code) => (
          <li key={code}>
            <Link href={`/${code}`} lang={code}>
              {LANG_META[code].native}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}