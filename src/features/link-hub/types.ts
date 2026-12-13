/**
 * The Link Hub (linktree.emmanuelstudio.dev) as stored in site_content under
 * the key "link-hub": one document with the profile, the links and the look.
 * Stored text is plain text only; nothing here is ever rendered as HTML.
 */

export const linkTypes = ["website", "social", "whatsapp", "email", "phone", "product", "project", "custom"] as const;
export type LinkType = (typeof linkTypes)[number];

export const platforms = [
  "instagram",
  "tiktok",
  "youtube",
  "facebook",
  "x",
  "linkedin",
  "snapchat",
  "pinterest",
  "telegram",
  "threads",
  "github",
  "behance",
  "dribbble",
  "spotify",
  "discord",
  "other",
] as const;
export type Platform = (typeof platforms)[number];

export const linkStyles = ["solid", "outline", "accent"] as const;
export const accents = ["champagne", "electric", "violet", "silver"] as const;
export type Accent = (typeof accents)[number];
export const overlays = ["soft", "medium", "strong"] as const;
export const artFocus = ["left", "centre", "right"] as const;
/** Colour of the panel under the art (the links sit on it). */
export const panels = ["champagne", "sand", "carton", "charcoal"] as const;
export type Panel = (typeof panels)[number];

/** Icons an admin can pick for a link; "auto" (or none) follows the link type. */
export const linkIcons = ["auto", "app", "sparkles", "grid", "briefcase", "bag", "globe", "calendar", "play", "book", "pen", "code", "star", "link"] as const;
export type LinkIcon = (typeof linkIcons)[number];

export interface HubLink {
  /** Stable id: analytics are counted against it. */
  id: string;
  type: LinkType;
  title: string;
  description?: string;
  /** website, custom, social: the https address. */
  url?: string;
  /** Optional icon; social and WhatsApp links always show their platform mark. */
  icon?: LinkIcon;
  /** social: which platform (decides the icon and the allowed hosts). */
  platform?: Platform;
  /** whatsapp, phone: international number, digits with an optional +. */
  phone?: string;
  /** whatsapp: optional message typed in for the visitor. */
  message?: string;
  /** email: address and an optional subject. */
  email?: string;
  subject?: string;
  /** product, project: the slug on the main site. */
  slug?: string;
  /** Optional picture (media reference: builtin:, storage: or https). */
  thumbnail?: string;
  sectionId?: string;
  visible: boolean;
  featured: boolean;
  badge?: string;
  buttonLabel?: string;
  /** ISO times; outside the window the link is hidden. */
  startsAt?: string;
  endsAt?: string;
  style: (typeof linkStyles)[number];
}

export interface HubSection {
  id: string;
  title: string;
}

export interface HubSocial {
  platform: Platform;
  url: string;
}

export interface LinkHubContent {
  profile: {
    name: string;
    title?: string;
    bio?: string;
    location?: string;
    website?: string;
    /** Media reference; empty means the brand's profile picture, then initials. */
    avatar?: string;
    email?: string;
    phone?: string;
    showContact: boolean;
  };
  socials: HubSocial[];
  sections: HubSection[];
  links: HubLink[];
  /** How many of the owner's links show. Up to 8 fit one phone screen; more make the page scroll. Default 8. */
  maxLinks?: number;
  /** The one automatic item: the main site's Work page. Shown unless switched off. */
  selectedWork?: { visible: boolean; description?: string };
  appearance: {
    /** Media references per layout; empty means the rendered sculpture. */
    art: { desktop?: string; tablet?: string; mobile?: string };
    focus: (typeof artFocus)[number];
    accent: Accent;
    overlay: (typeof overlays)[number];
    linkStyle: (typeof linkStyles)[number];
    /** Panel colour; missing means champagne. */
    panel?: Panel;
    announcement?: { text: string; url?: string; visible: boolean };
    footer?: string;
  };
  seo?: { title?: string; description?: string };
}
