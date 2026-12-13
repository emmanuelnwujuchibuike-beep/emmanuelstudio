import { AtSign, BookOpen, Briefcase, CalendarDays, Code2, Globe, LayoutGrid, Link2, Mail, PenTool, Phone, Play, ShoppingBag, Sparkles, Star, type LucideIcon } from "lucide-react";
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
import type { LinkIcon, LinkType, Platform } from "../types";

const picked: Record<Exclude<LinkIcon, "auto">, LucideIcon> = {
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

export function HubIcon({ type, platform, icon, className = "size-5" }: { type: LinkType; platform?: Platform; icon?: LinkIcon; className?: string }) {
  const key = type === "whatsapp" ? "whatsapp" : type === "social" ? platform : undefined;
  const mark = key ? marks[key] : undefined;
  if (mark) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
        <path d={mark.path} />
      </svg>
    );
  }
  const Icon =
    icon && icon !== "auto"
      ? picked[icon]
      : type === "social" ? (platform === "linkedin" ? Briefcase : AtSign) : type === "email" ? Mail : type === "phone" ? Phone : type === "product" ? ShoppingBag : type === "project" ? LayoutGrid : type === "custom" ? Link2 : Globe;
  return <Icon aria-hidden className={className} strokeWidth={1.6} />;
}
