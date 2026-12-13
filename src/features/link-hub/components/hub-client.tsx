"use client";

import { useEffect } from "react";
import { detectInApp, detectOS, handoffHref, handoffLabel, type InAppBrowser } from "../destination";

/*
 * The hub's only script, and it never stands between a tap and the link:
 *  - Counting: one beacon per page view and per tap (navigator.sendBeacon, so
 *    the browser sends it after leaving). A tap is counted as a tap, not as a
 *    visit to the destination.
 *  - Inside an in-app browser (Instagram, TikTok, Facebook…), web links get a
 *    small "Open in Safari / Chrome / browser" button. It tries once, on the
 *    visitor's own tap. If the page is still showing a moment later, the app
 *    blocked it: a short note explains the app's own menu and offers to copy
 *    the address. Nothing opens by itself and nothing repeats.
 */

const menuHelp: Partial<Record<InAppBrowser, string>> = {
  instagram: "Tap ••• at the top right, then “Open in external browser”.",
  tiktok: "Tap ••• at the top right, then “Open in browser”.",
  facebook: "Tap ••• at the top right, then “Open in external browser”.",
  x: "Tap the share icon, then “Open in browser”.",
  linkedin: "Tap ••• at the top right, then “Open in browser”.",
  snapchat: "Tap ••• , then “Open in browser”.",
  telegram: "Tap ••• at the top right, then “Open in browser”.",
};

function referrerCategory(inApp: InAppBrowser | null): string {
  if (inApp && ["instagram", "tiktok", "facebook", "x", "linkedin", "telegram", "snapchat", "pinterest"].includes(inApp)) return inApp;
  let host = "";
  try {
    host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\.|^m\.|^l\./, "") : "";
  } catch {
    host = "";
  }
  if (!host) return "direct";
  const map: [RegExp, string][] = [
    [/instagram\.com$/, "instagram"],
    [/tiktok\.com$/, "tiktok"],
    [/(facebook\.com|fb\.com|messenger\.com)$/, "facebook"],
    [/(^|\.)(x|twitter)\.com$|^t\.co$/, "x"],
    [/(youtube\.com|youtu\.be)$/, "youtube"],
    [/(linkedin\.com|lnkd\.in)$/, "linkedin"],
    [/whatsapp\.com$/, "whatsapp"],
    [/(t\.me|telegram\.org)$/, "telegram"],
    [/snapchat\.com$/, "snapchat"],
    [/(pinterest\.|pin\.it)/, "pinterest"],
    [/(google\.|bing\.com|duckduckgo\.com|yahoo\.|ecosia\.org|search\.brave\.com)/, "search"],
    [/emmanuelstudio\.dev$/, "site"],
  ];
  return map.find(([re]) => re.test(host))?.[1] ?? "other";
}

function deviceCategory(): string {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return "tablet";
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return "mobile";
  return "desktop";
}

export function HubClient({ endpoint = "/api/link-hub/event", track = true }: { endpoint?: string; track?: boolean }) {
  useEffect(() => {
    const ua = navigator.userAgent;
    const inApp = detectInApp(ua);
    const os = detectOS(ua, navigator.maxTouchPoints, navigator.platform);
    const ref = referrerCategory(inApp);
    const device = deviceCategory();
    const send = (kind: "view" | "click" | "handoff", linkId?: string) => {
      if (!track) return;
      const body = JSON.stringify({ kind, linkId, ref, device });
      try {
        if (!navigator.sendBeacon?.(endpoint, new Blob([body], { type: "application/json" }))) {
          void fetch(endpoint, { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
        }
      } catch {
        /* counting must never get in the way */
      }
    };
    send("view");

    const root = document.querySelector<HTMLElement>(".lh-root");
    const sheet = document.querySelector<HTMLElement>(".lh-sheet");
    if (inApp && root) {
      root.dataset.inapp = inApp;
      for (const b of document.querySelectorAll<HTMLButtonElement>("[data-handoff]")) {
        b.hidden = false;
        const l = b.querySelector("[data-handoff-label]");
        if (l) l.textContent = handoffLabel(os);
      }
      const help = sheet?.querySelector("[data-sheet-text]");
      if (help && menuHelp[inApp]) help.textContent = menuHelp[inApp]!;
    }

    let copyTarget = "";
    let timer: number | undefined;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-link],[data-copy],[data-close]");
      if (!el) return;
      if (el.hasAttribute("data-close")) {
        if (sheet) sheet.hidden = true;
        return;
      }
      if (el.hasAttribute("data-copy")) {
        void navigator.clipboard?.writeText(copyTarget).then(() => {
          el.textContent = "Copied";
        });
        return;
      }
      const handoff = el.getAttribute("data-handoff");
      if (handoff) {
        e.preventDefault();
        send("handoff", el.dataset.link);
        copyTarget = handoff;
        const target = handoffHref(handoff, os);
        const showHelp = () => {
          if (sheet && document.visibilityState === "visible") sheet.hidden = false;
        };
        if (!target) return showHelp();
        window.clearTimeout(timer);
        timer = window.setTimeout(showHelp, 1400);
        window.location.href = target;
        return;
      }
      send("click", el.dataset.link);
    };
    const onHide = () => window.clearTimeout(timer);
    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [endpoint, track]);
  return null;
}
