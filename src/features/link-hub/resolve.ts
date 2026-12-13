// Pure: turns stored Link Hub content into what the page renders. Used by the
// public page, the admin draft preview and the unit tests.
import type { BrandIdentity } from "@/features/branding/types";
import { defaultLinkHub, mainSiteUrl, selectedWorkDescription } from "./defaults";
import { destinationOf, isLive, platformInfo, type Destination } from "./destination";
import { linkHubSchema } from "./schema";
import type { HubLink, LinkHubContent, Platform } from "./types";

export interface ResolvedLink extends HubLink, Destination {
  thumbUrl: string | null;
}

export interface ArtSet {
  /** The built-in sculpture renders come in sizes; a library picture is one file. */
  desktop: { avif?: string; webp: string; srcSet?: string };
  tablet: { avif?: string; webp: string; srcSet?: string };
  mobile: { avif?: string; webp: string; srcSet?: string };
}

export interface ResolvedHub {
  profile: LinkHubContent["profile"] & { avatarUrl: string | null; initials: string; websiteShown: string | null };
  socials: { platform: Platform; label: string; href: string }[];
  featured: ResolvedLink | null;
  /** The one automatic item: the main site's Work page. */
  selectedWork: ResolvedLink | null;
  /** The owner's limit; above 8 the page is allowed to scroll. */
  maxLinks: number;
  groups: { id: string | null; title: string | null; links: ResolvedLink[] }[];
  contact: { email: string | null; phone: string | null };
  appearance: LinkHubContent["appearance"] & { artSet: ArtSet; customArt: boolean };
  seo: { title: string; description: string };
  /** Links skipped because their destination is incomplete or unsafe (admin preview only). */
  skipped: string[];
}

/** Looks up a media-library reference (builtin:, storage:, /media/, https://) as a URL. */
export type MediaUrl = (ref: string) => string | null;

const builtinArt = (layout: "desktop" | "tablet" | "mobile") => {
  const widths = { desktop: [1280, 1920, 2560], tablet: [834, 1240, 1640], mobile: [430, 780, 1170] }[layout];
  const set = (ext: string) => widths.map((w) => `/media/link-hub/sculpture-${layout}-${w}.${ext} ${w}w`).join(", ");
  return { avif: set("avif"), webp: `/media/link-hub/sculpture-${layout}-${widths[1]}.webp`, srcSet: set("webp") };
};

/** Turns the stored hub into what the page renders. Pure: the draft preview uses it too. */
export function resolveHub(content: LinkHubContent, brand: BrandIdentity, now: number, mediaUrl: MediaUrl): ResolvedHub {
  const urlOf = (ref: string | undefined) => (!ref ? null : ref.startsWith("https://") ? ref : mediaUrl(ref));
  const site = mainSiteUrl();
  const skipped: string[] = [];
  const resolved: ResolvedLink[] = [];
  const maxLinks = content.maxLinks ?? 8;
  for (const l of content.links) {
    if (!isLive(l, now)) continue;
    if (resolved.length >= maxLinks) break;
    const d = destinationOf(l, site);
    if (!d) {
      skipped.push(l.title);
      continue;
    }
    resolved.push({ ...l, ...d, thumbUrl: urlOf(l.thumbnail) });
  }
  const featured = resolved.find((l) => l.featured) ?? null;
  const rest = resolved.filter((l) => l !== featured);
  const groups: ResolvedHub["groups"] = [{ id: null, title: null, links: rest.filter((l) => !l.sectionId || !content.sections.some((s) => s.id === l.sectionId)) }];
  for (const s of content.sections) groups.push({ id: s.id, title: s.title, links: rest.filter((l) => l.sectionId === s.id) });

  const a = content.appearance;
  const custom = (ref: string | undefined) => {
    const u = urlOf(ref);
    return u ? { webp: u } : null;
  };
  const artSet: ArtSet = {
    desktop: custom(a.art.desktop) ?? builtinArt("desktop"),
    tablet: custom(a.art.tablet) ?? custom(a.art.desktop) ?? builtinArt("tablet"),
    mobile: custom(a.art.mobile) ?? builtinArt("mobile"),
  };
  const p = content.profile;
  const website = p.website ? destinationOf({ type: "website", url: p.website }, site) : null;
  const words = p.name.trim().split(/\s+/);
  return {
    profile: {
      ...p,
      // The Link Hub's own picture first, then the brand identity's profile photograph.
      avatarUrl: urlOf(p.avatar) ?? urlOf(brand.assets.profileImage ?? undefined),
      initials: (words[0]?.[0] ?? "") + (words.length > 1 ? (words.at(-1)?.[0] ?? "") : ""),
      websiteShown: website?.shown ?? null,
    },
    socials: content.socials.flatMap((s) => {
      const d = destinationOf({ type: "social", platform: s.platform, url: s.url }, site);
      return d ? [{ platform: s.platform, label: platformInfo[s.platform].label, href: d.href }] : [];
    }),
    featured,
    selectedWork:
      content.selectedWork?.visible === false
        ? null
        : {
            id: "selected-work",
            type: "website",
            title: "Selected work",
            description: content.selectedWork?.description || selectedWorkDescription,
            icon: "grid",
            visible: true,
            featured: false,
            style: "solid",
            href: new URL("/work", site).toString(),
            kind: "web",
            shown: `${site.host.replace(/^www\./, "")}/work`,
            thumbUrl: null,
          },
    maxLinks,
    groups: groups.filter((g) => g.links.length),
    contact: {
      email: p.showContact && p.email ? p.email : null,
      phone: p.showContact && p.phone ? (destinationOf({ type: "phone", phone: p.phone }, site)?.shown ?? null) : null,
    },
    appearance: { ...a, artSet, customArt: Boolean(a.art.desktop || a.art.mobile) },
    seo: {
      title: content.seo?.title || `${p.name}${p.title ? ` — ${p.title}` : ""}`,
      description: content.seo?.description || p.bio || brand.shortDescription,
    },
    skipped,
  };
}

/** The stored hub when it is complete and valid, else the brand-based default. */
export function hubFrom(stored: Partial<LinkHubContent> | null | undefined, brand: BrandIdentity): LinkHubContent {
  if (stored && Object.keys(stored).length) {
    const parsed = linkHubSchema.safeParse(stored);
    if (parsed.success) return parsed.data as LinkHubContent;
    console.error("[link-hub] stored hub is invalid; showing the default:", parsed.error.issues[0]?.message);
  }
  return defaultLinkHub(brand);
}

