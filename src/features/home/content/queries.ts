import "server-only";

import { defaultHomepage } from "./defaults";
import type { HomepageContent, HomepageOverrides } from "./types";

/** Merges stored edits over the defaults, then filters and sorts sections. */
export function resolveHomepage(overrides: HomepageOverrides = {}): HomepageContent {
  const edits = new Map(overrides.sections?.map((section) => [section.id, section]));
  return {
    ...defaultHomepage,
    ...overrides.content,
    sections: defaultHomepage.sections
      .map((section) => ({ ...section, ...edits.get(section.id) }))
      .filter((section) => section.visible)
      .sort((a, b) => a.order - b.order),
  };
}

/**
 * Homepage content. Part 12 loads the saved `HomepageOverrides` here, cached
 * and tagged like `getBrand()`, and passes them to `resolveHomepage`.
 */
export async function getHomepage(): Promise<HomepageContent> {
  return resolveHomepage();
}
