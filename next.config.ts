import type { NextConfig } from "next";
import { heroPages, heroPreloadHeader } from "./src/components/layout/page-hero-art";

/**
 * Baseline security headers applied to every route.
 * A full Content-Security-Policy is deliberately deferred until the
 * third-party origins (Supabase storage, analytics, fonts) are final.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

/** Public brand assets in Supabase Storage may be optimised by next/image. */
function supabaseImagePatterns(): NonNullable<NonNullable<NextConfig["images"]>["remotePatterns"]> {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return [];
  try {
    const url = new URL(raw);
    return [
      {
        protocol: url.protocol.replace(":", "") as "https" | "http",
        hostname: url.hostname,
        pathname: "/storage/v1/object/public/**",
      },
    ];
  } catch {
    return [];
  }
}

/*
 * Link Hub on its own subdomain, from this same app and deployment:
 *  - linktree.<domain>/            → the /link-hub page (rewrite: the address stays)
 *  - linktree.<domain>/robots.txt  and /sitemap.xml → the hub's own
 *  - any other path on that host   → the same path on the main site (308)
 * Matches "linktree." on any domain, so linktree.localhost works locally.
 * Once the subdomain is live, setting NEXT_PUBLIC_LINK_HUB_URL also sends
 * main-site visits to /link-hub over to it.
 */
const linkHubHost = [{ type: "host" as const, value: "linktree\\..+" }];
// Same rule as mainSiteUrl() in features/link-hub/defaults: an https site URL, else the live site.
const mainSite = (/^https:\/\//.test(process.env.NEXT_PUBLIC_SITE_URL ?? "") ? process.env.NEXT_PUBLIC_SITE_URL! : "https://www.emmanuelstudio.dev").replace(/\/$/, "");
const linkHubUrl = process.env.NEXT_PUBLIC_LINK_HUB_URL?.replace(/\/$/, "");
const linkHubHeaders = [
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Next.js inlines its bootstrap and the page is prerendered, so no per-request nonce.
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'none'",
      "object-src 'none'",
    ].join("; "),
  },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  reactStrictMode: true,

  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseImagePatterns(),
  },

  experimental: {
    // Tree-shake barrel-heavy packages so only used exports ship.
    optimizePackageImports: [
      "lucide-react",
      "@react-three/drei",
      "motion",
    ],
  },

  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: linkHubHost, destination: "/link-hub" },
        { source: "/robots.txt", has: linkHubHost, destination: "/link-hub/robots.txt" },
        { source: "/sitemap.xml", has: linkHubHost, destination: "/link-hub/sitemap.xml" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },

  async redirects() {
    return [
      { source: "/link-hub", has: linkHubHost, destination: "/", permanent: true },
      {
        source: "/:path((?!_next/|api/link-hub/|media/link-hub/|link-hub/|robots\\.txt|sitemap\\.xml|favicon\\.ico|icon|apple-icon).+)",
        has: linkHubHost,
        destination: `${mainSite}/:path`,
        permanent: true,
      },
      ...(linkHubUrl ? [{ source: "/link-hub", missing: linkHubHost, destination: linkHubUrl, permanent: false }] : []),
    ];
  },

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The Link Hub loads only its own scripts, styles and fonts, and pictures
      // from this site or https storage, so it gets a strict policy of its own.
      { source: "/:path*", has: linkHubHost, headers: linkHubHeaders },
      { source: "/link-hub", headers: linkHubHeaders },
      // The Link Hub draft preview shows itself in a frame at phone/tablet/desktop sizes.
      {
        source: "/admin/link-hub-preview",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        ],
      },
      // Pathway heroes: preload the room picture with the document only, never on a prefetch.
      ...Object.entries(heroPages).map(([source, art]) => ({
        source,
        missing: [{ type: "header" as const, key: "rsc" }],
        headers: [{ key: "Link", value: heroPreloadHeader(art) }],
      })),
    ];
  },
};

export default nextConfig;
