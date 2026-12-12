import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/client", "/api", "/foundation"],
    },
    host: getSiteUrl().origin,
    sitemap: new URL("/sitemap.xml", getSiteUrl()).toString(),
  };
}
