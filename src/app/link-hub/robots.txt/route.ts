import { linkHubUrl } from "@/features/link-hub/defaults";

/** robots.txt for the Link Hub's own host (rewritten here from linktree.<domain>/robots.txt). */
export function GET() {
  const base = linkHubUrl();
  const body = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${new URL("/sitemap.xml", base)}\n`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
