import { PUBLIC_SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /login",
    "Disallow: /dashboard",
    "Disallow: /admin",
    "Disallow: /api/",
    `Sitemap: ${new URL("/sitemap.xml", PUBLIC_SITE_URL)}`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
