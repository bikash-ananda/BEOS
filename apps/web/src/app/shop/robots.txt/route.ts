export const dynamic = "force-static";

export function GET() {
  const body = [
    "User-agent: *",
    "Allow: /",
    "Disallow: /store/checkout",
    "Disallow: /store/quote",
    "Disallow: /store/track",
    "Disallow: /api/",
    "Sitemap: https://shop.mitrasolution.com.np/sitemap.xml",
    "",
  ].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
