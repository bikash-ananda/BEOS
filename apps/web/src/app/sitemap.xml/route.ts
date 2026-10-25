import { PUBLIC_SITE_URL } from "@/lib/site";
import { en } from "@/site/content/en";
import { DEFAULT_LANG, LANG_META, SITE_LANGS } from "@/site/languages";

export const dynamic = "force-static";

const PATHS = [
  "",
  "/services",
  ...en.services.items.map((item) => `/services/${item.slug}`),
  "/global-services",
  "/industries",
  "/projects",
  "/team",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
];

const abs = (path: string) => new URL(path, PUBLIC_SITE_URL).toString();

export function GET() {
  const entries = PATHS.flatMap((path) =>
    SITE_LANGS.map((lang) => {
      const links = SITE_LANGS.map(
        (alt) =>
          `    <xhtml:link rel="alternate" hreflang="${LANG_META[alt].hreflang}" href="${abs(`/${alt}${path}`)}" />`,
      ).concat(
        `    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(`/${DEFAULT_LANG}${path}`)}" />`,
      );
      return `  <url>\n    <loc>${abs(`/${lang}${path}`)}</loc>\n${links.join("\n")}\n  </url>`;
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

