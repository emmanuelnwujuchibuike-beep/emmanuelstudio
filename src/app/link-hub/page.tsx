import type { Metadata, Viewport } from "next";
import { HubClient } from "@/features/link-hub/components/hub-client";
import { HubView } from "@/features/link-hub/components/hub-view";
import { linkHubUrl } from "@/features/link-hub/defaults";
import { getLinkHub } from "@/features/link-hub/queries";
import "@/styles/link-hub.css";

/*
 * The Link Hub. Served at linktree.emmanuelstudio.dev/ (a host rewrite in
 * next.config.ts maps that host's "/" here); its canonical address is the
 * subdomain, so the copy reachable at /link-hub on the main domain is never
 * indexed as a duplicate.
 */

export const viewport: Viewport = { themeColor: "#0a0a0c", colorScheme: "dark", viewportFit: "cover", width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false };

export async function generateMetadata(): Promise<Metadata> {
  const hub = await getLinkHub();
  const url = linkHubUrl();
  const image = { url: "/media/link-hub/og.jpg", width: 1200, height: 630, alt: `${hub.profile.name}: links` };
  return {
    metadataBase: url,
    title: { absolute: hub.seo.title },
    description: hub.seo.description,
    alternates: { canonical: url.toString() },
    robots: { index: true, follow: true },
    openGraph: { type: "profile", url: url.toString(), title: hub.seo.title, description: hub.seo.description, siteName: hub.profile.name, images: [image] },
    twitter: { card: "summary_large_image", title: hub.seo.title, description: hub.seo.description, images: [image.url] },
  };
}

export default async function LinkHubPage() {
  const hub = await getLinkHub();
  return (
    <>
      <HubView hub={hub} pageUrl={linkHubUrl().toString()} />
      <HubClient />
    </>
  );
}
