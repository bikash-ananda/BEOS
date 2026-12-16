import { DEFAULT_LANG, LANG_META, SITE_LANGS } from "@/site/languages";

export const dynamic = "force-static";

const PATHS = ["/store"];
const absolute = (path: string) => new URL(path, "https://shop.mitrasolution.com.np").toString();

export function GET() {
  const entries = PATHS.flatMap((path) =>
    SITE_LANGS.map((lang) => {
      const alternates = SITE_LANGS.map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${LANG_META[alt].hreflang}" href="${absolute(`/${alt}${path}`)}" />`,
      ).concat(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${absolute(`/${DEFAULT_LANG}${path}`)}" />`,
      );
      return `  <url>\n    <loc>${absolute(`/${lang}${path}`)}</loc>\n${alternates.join("\n")}\n  </url>`;
    }),
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join("\n")}\n</urlset>\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
