import { linkHubUrl } from "@/features/link-hub/defaults";

/** The Link Hub is one page; its sitemap lists just that page. */
export function GET() {
  const url = linkHubUrl().toString();
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${url}</loc><changefreq>weekly</changefreq><priority>1</priority></url></urlset>\n`;
  return new Response(body, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
