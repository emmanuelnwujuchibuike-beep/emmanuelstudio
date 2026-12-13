// Renders the Link Hub page markup with N sample links (real icons, real
// layout), for layout screenshots only. Nothing is saved anywhere.
// Usage: npx tsx scripts/render-link-hub-sample.mts <count> <out.html>
import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultBrand } from "../src/features/branding/defaults";
import { HubView } from "../src/features/link-hub/components/hub-view";
import { defaultLinkHub } from "../src/features/link-hub/defaults";
import { resolveHub } from "../src/features/link-hub/resolve";
import type { HubLink } from "../src/features/link-hub/types";

const [count = "8", out = "sample.html"] = process.argv.slice(2);
const n = Number(count);
const sample: Omit<HubLink, "id" | "visible" | "featured" | "style">[] = [
  { type: "whatsapp", title: "WhatsApp", phone: "+2348000000000" },
  { type: "social", title: "TikTok", platform: "tiktok", url: "https://www.tiktok.com/@sample" },
  { type: "social", title: "Instagram", platform: "instagram", url: "https://www.instagram.com/sample" },
  { type: "social", title: "X", platform: "x", url: "https://x.com/sample" },
  { type: "social", title: "YouTube", platform: "youtube", url: "https://www.youtube.com/@sample" },
  { type: "website", title: "Website", icon: "globe", url: "https://www.emmanuelstudio.dev/" },
  { type: "custom", title: "App", icon: "app", url: "https://apps.apple.com/app/sample" },
  { type: "social", title: "LinkedIn", platform: "linkedin", url: "https://www.linkedin.com/in/sample" },
  { type: "social", title: "Telegram", platform: "telegram", url: "https://t.me/sample" },
  { type: "social", title: "Facebook", platform: "facebook", url: "https://www.facebook.com/sample" },
  { type: "social", title: "Snapchat", platform: "snapchat", url: "https://www.snapchat.com/add/sample" },
  { type: "custom", title: "Product", icon: "bag", url: "https://www.emmanuelstudio.dev/products" },
];
const content = defaultLinkHub(defaultBrand);
content.maxLinks = Math.max(8, n);
content.links = sample.slice(0, n).map((l, i) => ({ ...l, id: `sample-${i}`, visible: true, featured: false, style: "solid" }) as HubLink);
const hub = resolveHub(content, defaultBrand, Date.now(), (r) => r);
writeFileSync(out, renderToStaticMarkup(createElement(HubView, { hub, pageUrl: "https://linktree.emmanuelstudio.dev/" })));
console.log(`${hub.groups[0]!.links.length} links rendered${hub.skipped.length ? `, skipped: ${hub.skipped.join(", ")}` : ""}`);
