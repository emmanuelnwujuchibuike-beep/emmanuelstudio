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

const site = (path: string) => new URL(path, mainSiteUrl()).toString();

const link = (id: string, title: string, description: string, url: string, extra: Partial<HubLink> = {}): HubLink => ({
  id,
  type: "website",
  title,
  description,
  url,
  visible: true,
  featured: false,
  style: "solid",
  ...extra,
});

/**
 * Until the admin publishes a hub, it shows the brand's published identity and
 * the main site's real pages. Nothing is invented: social shortcuts and
 * WhatsApp appear only when the brand already has them.
 */
export function defaultLinkHub(brand: BrandIdentity): LinkHubContent {
  const socials: HubSocial[] = [];
  for (const [key, platform] of Object.entries(brandSocials)) {
    const url = brand.social[key as SocialPlatform];
    if (url && platform) socials.push({ platform, url });
  }
  const links: HubLink[] = [
    link("start-project", "Start a project", "Websites, applications and SaaS products, designed and built.", site("/start-a-project"), {
      featured: true,
      badge: "Featured",
      buttonLabel: "Start a project",
      icon: "sparkles",
    }),
    link("selected-work", "Selected work", "Films, websites, applications and products.", site("/work"), { icon: "grid" }),
    link("hire-me", "Hire me", "For a project, a month, a week or an hour.", site("/hire"), { icon: "briefcase" }),
    link("products", "Products", "Paid projects with clear scopes and prices.", site("/products"), { icon: "bag" }),
    link("website", "Website", "Services, work, products and contact.", site("/"), { icon: "globe" }),
  ];
  if (brand.contact.whatsapp) {
    links.push({ id: "whatsapp", type: "whatsapp", title: "WhatsApp", description: "Send a message", phone: brand.contact.whatsapp, visible: true, featured: false, style: "solid" });
  }
  return {
    profile: {
      name: brand.brandName,
      title: brand.professionalTitle ?? undefined,
      bio: brand.shortDescription,
      location: brand.contact.location ?? undefined,
      website: site("/"),
      email: brand.contact.primaryEmail ?? undefined,
      showContact: false,
    },
    socials,
    sections: [],
    links,
    appearance: { art: {}, focus: "right", accent: "champagne", overlay: "medium", linkStyle: "solid" },
  };
}
