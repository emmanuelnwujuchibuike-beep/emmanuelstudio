import { AtSign, BookOpen, Briefcase, CalendarDays, Code2, Globe, LayoutGrid, Link2, Mail, PenTool, Phone, Play, ShoppingBag, Smartphone, Sparkles, Star, type LucideIcon } from "lucide-react";
import {
  siBehance,
  siDiscord,
  siDribbble,
  siFacebook,
  siGithub,
  siInstagram,
  siPinterest,
  siSnapchat,
  siSpotify,
  siTelegram,
  siThreads,
  siTiktok,
  siWhatsapp,
  siX,
  siYoutube,
} from "simple-icons";
import { platformInfo } from "../destination";
import type { LinkIcon, LinkType, Platform } from "../types";

const picked: Record<Exclude<LinkIcon, "auto">, LucideIcon> = {
  app: Smartphone,
  sparkles: Sparkles,
  grid: LayoutGrid,
  briefcase: Briefcase,
  bag: ShoppingBag,
  globe: Globe,
  calendar: CalendarDays,
  play: Play,
  book: BookOpen,
  pen: PenTool,
  code: Code2,
  star: Star,
  link: Link2,
};

/*
 * Platform marks come from Simple Icons (CC0), drawn in the text colour, never
 * in imitation of the platform's own button. LinkedIn asked Simple Icons to
 * remove its mark, so it gets a neutral icon beside its name.
 */
const marks: Partial<Record<Platform | "whatsapp", { path: string }>> = {
  instagram: siInstagram,
  tiktok: siTiktok,
  youtube: siYoutube,
  facebook: siFacebook,
  x: siX,
  snapchat: siSnapchat,
  pinterest: siPinterest,
  telegram: siTelegram,
  threads: siThreads,
  github: siGithub,
  behance: siBehance,
  dribbble: siDribbble,
  spotify: siSpotify,
  discord: siDiscord,
  whatsapp: siWhatsapp,
};

/** The platform an address belongs to, from its host (www.tiktok.com → tiktok). */
function platformOf(href?: string): Platform | "whatsapp" | "app" | undefined {
  if (!href) return undefined;
  let host: string;
  try {
    host = new URL(href).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return undefined;
  }
  if (host === "wa.me" || host.endsWith("whatsapp.com")) return "whatsapp";
  if (host === "apps.apple.com" || host === "play.google.com" || host === "testflight.apple.com") return "app";
  for (const [p, info] of Object.entries(platformInfo)) if (info.hosts.some((h) => host === h || host.endsWith(`.${h}`))) return p as Platform;
  return undefined;
}

/**
 * The button's icon: the platform's own mark when the link is on a known
 * platform (by its type, or by its address, so a "Website" link to tiktok.com
 * still shows TikTok), unless the admin picked an icon; otherwise by type.
 */
export function HubIcon({ type, platform, icon, href, className = "size-5" }: { type: LinkType; platform?: Platform; icon?: LinkIcon; href?: string; className?: string }) {
  const picks = icon && icon !== "auto";
  const found = type === "whatsapp" ? "whatsapp" : type === "social" && platform && platform !== "other" ? platform : picks ? undefined : platformOf(href);
  const key = found === "app" ? undefined : found;
  if (found === "app") return <Smartphone aria-hidden className={className} strokeWidth={1.6} />;
  if (key === "linkedin") return <Briefcase aria-hidden className={className} strokeWidth={1.6} />;
  const mark = key ? marks[key] : undefined;
  if (mark) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
        <path d={mark.path} />
      </svg>
    );
  }
  const Icon =
    picks
      ? picked[icon]
      : type === "social" ? (platform === "linkedin" ? Briefcase : AtSign) : type === "email" ? Mail : type === "phone" ? Phone : type === "product" ? ShoppingBag : type === "project" ? LayoutGrid : type === "custom" ? Link2 : Globe;
  return <Icon aria-hidden className={className} strokeWidth={1.6} />;
}
