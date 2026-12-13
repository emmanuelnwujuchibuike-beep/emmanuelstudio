import type { HubLink, Platform } from "./types";

/*
 * Where every link goes, worked out in one place and used by the page, the
 * admin preview and the tests. Only https, mailto: and tel: ever come out of
 * here, and the address shown under each link is the real one.
 */

export const platformInfo: Record<Platform, { label: string; hosts: string[] }> = {
  instagram: { label: "Instagram", hosts: ["instagram.com"] },
  tiktok: { label: "TikTok", hosts: ["tiktok.com"] },
  youtube: { label: "YouTube", hosts: ["youtube.com", "youtu.be"] },
  facebook: { label: "Facebook", hosts: ["facebook.com", "fb.com", "fb.me"] },
  x: { label: "X", hosts: ["x.com", "twitter.com"] },
  linkedin: { label: "LinkedIn", hosts: ["linkedin.com"] },
  snapchat: { label: "Snapchat", hosts: ["snapchat.com"] },
  pinterest: { label: "Pinterest", hosts: ["pinterest.com", "pin.it"] },
  telegram: { label: "Telegram", hosts: ["t.me", "telegram.me"] },
  threads: { label: "Threads", hosts: ["threads.net", "threads.com"] },
  github: { label: "GitHub", hosts: ["github.com"] },
  behance: { label: "Behance", hosts: ["behance.net"] },
  dribbble: { label: "Dribbble", hosts: ["dribbble.com"] },
  spotify: { label: "Spotify", hosts: ["open.spotify.com", "spotify.com"] },
  discord: { label: "Discord", hosts: ["discord.gg", "discord.com"] },
  other: { label: "Other", hosts: [] },
};

/** A real https address with a public host name: no credentials, no IPs, no localhost. */
export function safeHttps(raw: string | undefined): URL | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (!host.includes(".") || host.endsWith(".") || /^[\d.]+$/.test(host) || host.startsWith("[")) return null;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return null;
  return url;
}

export function hostMatches(url: URL, hosts: string[]): boolean {
  const h = url.hostname.toLowerCase();
  return hosts.some((allowed) => h === allowed || h.endsWith(`.${allowed}`));
}

/** International number: digits only, 8 to 15 of them (E.164), first digit not 0. */
export function phoneDigits(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export const emailPattern = /^[^\s@<>()"',;:\\]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

export function whatsappUrl(phone: string, message?: string): string | null {
  const digits = phoneDigits(phone);
  if (!digits) return null;
  const text = message?.trim();
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export interface Destination {
  href: string;
  /** web: an https page (browser handoff applies); app: a scheme the device hands to an app. */
  kind: "web" | "mail" | "phone";
  /** What the visitor is told they are opening. */
  shown: string;
}

const display = (url: URL) => `${url.hostname.replace(/^www\./, "")}${url.pathname === "/" ? "" : url.pathname}`.replace(/\/$/, "");

/** The real destination of a link, or null when it is not safe or not complete. */
export function destinationOf(link: Pick<HubLink, "type" | "url" | "platform" | "phone" | "message" | "email" | "subject" | "slug">, siteUrl: URL): Destination | null {
  switch (link.type) {
    case "website":
    case "custom": {
      const url = safeHttps(link.url);
      return url ? { href: url.toString(), kind: "web", shown: display(url) } : null;
    }
    case "social": {
      const url = safeHttps(link.url);
      if (!url || !link.platform) return null;
      const hosts = platformInfo[link.platform].hosts;
      if (hosts.length && !hostMatches(url, hosts)) return null;
      return { href: url.toString(), kind: "web", shown: display(url) };
    }
    case "whatsapp": {
      const href = link.phone ? whatsappUrl(link.phone, link.message) : null;
      return href ? { href, kind: "web", shown: "WhatsApp chat" } : null;
    }
    case "email": {
      const email = link.email?.trim();
      if (!email || !emailPattern.test(email) || email.length > 200) return null;
      const subject = link.subject?.trim();
      return { href: `mailto:${email}${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`, kind: "mail", shown: email };
    }
    case "phone": {
      const digits = phoneDigits(link.phone);
      return digits ? { href: `tel:+${digits}`, kind: "phone", shown: `+${digits}` } : null;
    }
    case "product":
    case "project": {
      if (!link.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(link.slug)) return null;
      const url = new URL(`/${link.type === "product" ? "products" : "work"}/${link.slug}`, siteUrl);
      return { href: url.toString(), kind: "web", shown: display(url) };
    }
  }
}

/** A link is shown when it is switched on, complete, and inside its schedule. */
export function isLive(link: Pick<HubLink, "visible" | "startsAt" | "endsAt">, now: number): boolean {
  if (!link.visible) return false;
  if (link.startsAt && Date.parse(link.startsAt) > now) return false;
  if (link.endsAt && Date.parse(link.endsAt) <= now) return false;
  return true;
}

/** The next moment a scheduled link appears or disappears, so the cached page can refresh then. */
export function nextScheduleChange(links: Pick<HubLink, "visible" | "startsAt" | "endsAt">[], now: number): number | null {
  let next: number | null = null;
  for (const l of links) {
    if (!l.visible) continue;
    for (const t of [l.startsAt, l.endsAt]) {
      const at = t ? Date.parse(t) : NaN;
      if (at > now && (next === null || at < next)) next = at;
    }
  }
  return next;
}

/* ---- Browser handoff ----------------------------------------------------------- */

export type InAppBrowser = "instagram" | "tiktok" | "facebook" | "x" | "snapchat" | "linkedin" | "telegram" | "line" | "wechat" | "pinterest" | "other-webview";
export type OS = "ios" | "android" | "other";

/** Recognises the common in-app browsers from their user agent. */
export function detectInApp(ua: string): InAppBrowser | null {
  if (/Instagram/i.test(ua)) return "instagram";
  if (/BytedanceWebview|musical_ly|TikTok|trill_/i.test(ua)) return "tiktok";
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) return "facebook";
  if (/Snapchat/i.test(ua)) return "snapchat";
  if (/LinkedInApp/i.test(ua)) return "linkedin";
  if (/Twitter|TwitterAndroid/i.test(ua)) return "x";
  if (/Telegram/i.test(ua)) return "telegram";
  if (/\bLine\//i.test(ua)) return "line";
  if (/MicroMessenger/i.test(ua)) return "wechat";
  if (/Pinterest/i.test(ua)) return "pinterest";
  if (/; wv\)/.test(ua)) return "other-webview";
  return null;
}

export function detectOS(ua: string, maxTouchPoints = 0, platform = ""): OS {
  if (/iPhone|iPad|iPod/i.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "other";
}

/**
 * The best supported way to reopen an https page in the system browser.
 * Android: an intent URL that names Chrome, falling back to the page itself if
 * Chrome is missing. iOS 17+: the x-safari-https scheme; some in-app browsers
 * block it, so the page also explains the browser's own menu. Elsewhere there
 * is no reliable scheme: the menu instructions only.
 */
export function handoffHref(href: string, os: OS): string | null {
  const url = safeHttps(href);
  if (!url) return null;
  if (os === "android") {
    const rest = `${url.host}${url.pathname}${url.search}`;
    return `intent://${rest}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(url.toString())};end`;
  }
  if (os === "ios") return `x-safari-${url.toString()}`;
  return null;
}

export const handoffLabel = (os: OS) => (os === "ios" ? "Open in Safari" : os === "android" ? "Open in Chrome" : "Open in browser");
