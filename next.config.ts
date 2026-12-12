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

  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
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
