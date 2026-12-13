import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, Outfit, Sora } from "next/font/google";
import { AmbientBackground } from "@/components/layout/background";
import { SkipLink } from "@/components/layout/skip-link";
import { palette } from "@/config/design-tokens";
import { BrandProvider } from "@/features/branding";
import { buildRootMetadata, getBrand } from "@/features/branding/server";
import "./globals.css";

/*
 * Typography matches the FrenzSave download page (svideodownload):
 *  - Outfit     → display / large headings and the brand name (its `font-brand`)
 *  - Hanken Grotesk → body, labels, buttons (its `.frenz-ui` body face)
 *  - Sora       → small section / card headings (its `font-heading`)
 * All three are variable fonts (one file each, every weight), self-hosted by
 * next/font with size-adjusted fallbacks so the swap does not shift layout.
 * Outfit and Hanken are preloaded (they paint the hero); Sora is only fetched
 * by a page whose text uses it.
 */
const display = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-hanken", display: "swap" });
const subheading = Sora({ subsets: ["latin"], variable: "--font-sora", display: "swap", preload: false });

/**
 * Site-wide metadata comes from the published brand (cached; refreshed on
 * publish). Falls back to the Emmanuel Chris defaults without Supabase.
 */
export async function generateMetadata(): Promise<Metadata> {
  return buildRootMetadata(await getBrand());
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: palette.carton },
    { media: "(prefers-color-scheme: dark)", color: palette.canvas },
  ],
  colorScheme: "light dark",
  width: "device-width",
  initialScale: 1,
  // Screen lock (owner's request): no pinch zoom on any page. See base.css.
  maximumScale: 1,
  userScalable: false,
  // Draw edge to edge on notched phones / installed PWAs. Header, menu,
  // gutters, footer and floating controls pad themselves with
  // env(safe-area-inset-*), so nothing sits under the notch or home bar.
  viewportFit: "cover",
};

/*
 * Light or dark, decided before anything is painted: the visitor's choice in
 * the menu, else their device's setting. The admin area stays dark.
 */
const theme = `(function(){if(/^\\/(admin|client|foundation|link-hub)/.test(location.pathname)||/^linktree\\./.test(location.hostname))return;var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)");function a(){var t=null;try{t=localStorage.getItem("theme")}catch(e){}d.dataset.theme=t==="dark"||t==="light"?t:m.matches?"dark":"light"}a();m.addEventListener("change",a);addEventListener("theme",a);addEventListener("storage",a)})()`;

/*
 * Screen lock, the half CSS cannot do: iOS Safari ignores user-scalable=no and
 * still pinch-zooms, so its gesture events are cancelled here.
 */
const lock = `(function(){function n(e){e.preventDefault()}["gesturestart","gesturechange","gestureend"].forEach(function(t){document.addEventListener(t,n,{passive:false})})})()`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const brand = await getBrand();
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${display.variable} ${body.variable} ${subheading.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: theme }} />
        <script dangerouslySetInnerHTML={{ __html: lock }} />
      </head>
      <body className="flex min-h-full flex-col bg-canvas text-ink">
        <SkipLink />
        <AmbientBackground />
        <BrandProvider brand={brand}>{children}</BrandProvider>
      </body>
    </html>
  );
}
