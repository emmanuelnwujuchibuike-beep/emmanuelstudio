import "server-only";

import { getPublishedContent } from "@/features/content/queries";
import { defaultHomepage } from "./defaults";
import type { HomepageContent, HomepageOverrides } from "./types";

/**
 * Merges stored edits over the defaults, then filters and sorts sections.
 * The hero is always shown first: its artwork and statement are fixed, and
 * only its two first button labels and destinations can be edited.
 */
export function resolveHomepage(overrides: HomepageOverrides = {}): HomepageContent {
  const edits = new Map(overrides.sections?.map((section) => [section.id, section]));
  return {
    ...defaultHomepage,
    ...overrides.content,
    sections: defaultHomepage.sections
      .map((section) => {
        const merged = { ...section, ...edits.get(section.id) };
        return section.id === "hero" ? { ...merged, visible: true, order: 0, heading: section.heading } : merged;
      })
      .filter((section) => section.visible)
      .sort((a, b) => a.order - b.order),
  };
}

/** Homepage content: the published edits (site_content "homepage") over the defaults. */
export async function getHomepage(): Promise<HomepageContent> {
  return resolveHomepage(await getPublishedContent("homepage"));
}
