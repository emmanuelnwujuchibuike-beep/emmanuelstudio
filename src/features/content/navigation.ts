import "server-only";

import { footerColumns, hireCta, legalNav, primaryCta, primaryNav, type FooterColumn, type NavItem } from "@/config/navigation";
import { getPublishedContent } from "./queries";
import { lockedNavHrefs } from "./schema";
import type { NavigationContent, FooterContent } from "./types";

export interface SiteNavigation {
  primary: NavItem[];
  mobile: NavItem[];
  cta: NavItem;
  hire: NavItem;
  footerColumns: FooterColumn[];
  legal: readonly NavItem[];
}

/**
 * The header, menu and footer links: the defaults in config/navigation.ts with
 * the published edits applied. Edits can rename, describe, reorder and hide
 * links; they can't add destinations to the header, change where the calls to
 * action go, hide the customer pathways, or remove the legal links.
 */
export function resolveNavigation(nav: NavigationContent = {}, footer: FooterContent = {}): SiteNavigation {
  const edits = new Map(nav.items?.map((i) => [i.href, i]));
  const primary = primaryNav
    .map((item, index) => {
      const edit = edits.get(item.href);
      const locked = (lockedNavHrefs as readonly string[]).includes(item.href);
      return {
        item: { ...item, label: edit?.label || item.label, description: edit?.description || item.description },
        visible: locked ? true : edit?.visible !== false,
        order: edit?.order ?? index,
      };
    })
    .filter((x) => x.visible)
    .sort((a, b) => a.order - b.order)
    .map((x) => x.item);

  const improve = { label: "Improve a product", href: "/improve", description: "Repair, redesign or upgrade what you have" };
  // The phone menu: Home first, Improve before About (as in config/navigation.ts).
  const aboutAt = primary.findIndex((i) => i.href === "/about");
  const mobile = [{ label: "Home", href: "/" }, ...(aboutAt < 0 ? [...primary, improve] : [...primary.slice(0, aboutAt), improve, ...primary.slice(aboutAt)])];

  return {
    primary,
    mobile,
    cta: { ...primaryCta, label: nav.ctaLabel || primaryCta.label },
    hire: { ...hireCta, label: nav.hireLabel || hireCta.label },
    footerColumns: footer.columns?.length ? footer.columns.map((c) => ({ title: c.title, links: c.links })) : footerColumns.map((c) => ({ ...c, links: [...c.links] })),
    legal: legalNav,
  };
}

export async function getSiteNavigation(): Promise<SiteNavigation> {
  const [nav, footer] = await Promise.all([getPublishedContent("navigation"), getPublishedContent("footer")]);
  return resolveNavigation(nav, footer);
}
