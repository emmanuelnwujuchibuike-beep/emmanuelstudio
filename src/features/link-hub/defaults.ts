import type { BrandIdentity, SocialPlatform } from "@/features/branding/types";
import type { HubLink, HubSocial, LinkHubContent, Platform } from "./types";

/** The main site's public address: the configured one when it is https, else the live domain. */
export function mainSiteUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    const url = new URL(raw ?? "");
    if (url.protocol === "https:") return url;
  } catch {
    /* fall through */
  }
  return new URL("https://www.emmanuelstudio.dev");
}

/** The hub's own address, for its canonical URL and sharing data. */
export function linkHubUrl(): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_LINK_HUB_URL || "https://linktree.emmanuelstudio.dev");
  } catch {
    return new URL("https://linktree.emmanuelstudio.dev");
  }
}

const brandSocials: Partial<Record<SocialPlatform, Platform>> = {
  instagram: "instagram",
  youtube: "youtube",
  facebook: "facebook",
  twitter: "x",
  linkedin: "linkedin",
  github: "github",
};

/** The automatic main button (id "selected-work"): it opens the main site's landing page. */
export const selectedWorkTitle = "Start or view project";
/** Its wording unless the owner changes it. */
export const selectedWorkDescription = "Start a new project, or view websites, apps, products and films.";
/** The wording before the rename; a hub saved with it shows the new wording. */
export const oldSelectedWorkDescription = "Explore selected websites, applications, products and films.";

/**
 * Until the admin publishes a hub, it shows the brand's published identity and
 * one link to the main site. Nothing is invented: social shortcuts
 * appear only when the brand already has them; every other link is the owner's.
 */
export function defaultLinkHub(brand: BrandIdentity): LinkHubContent {
  const socials: HubSocial[] = [];
  for (const [key, platform] of Object.entries(brandSocials)) {
    const url = brand.social[key as SocialPlatform];
    if (url && platform) socials.push({ platform, url });
  }
  // The only automatic item is "Start or view project" (selectedWork below); every
  // link (WhatsApp, TikTok, Instagram, X, website, app…) is added by the owner.
  const links: HubLink[] = [];
  return {
    profile: {
      name: brand.brandName,
      title: brand.professionalTitle ?? undefined,
      bio: brand.shortDescription,
      location: brand.contact.location ?? undefined,
      email: brand.contact.primaryEmail ?? undefined,
      showContact: false,
    },
    socials,
    sections: [],
    links,
    maxLinks: 8,
    selectedWork: { visible: true, description: selectedWorkDescription },
    appearance: { art: {}, focus: "right", accent: "champagne", overlay: "medium", linkStyle: "solid", panel: "champagne" },
  };
}
