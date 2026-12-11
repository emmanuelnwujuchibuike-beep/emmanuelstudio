import "server-only";

import type { HirePackage } from "./types";

/**
 * Active hiring packages, featured first. Part 10 queries the database here.
 * Empty until then, which shows the section's "not yet published" state.
 */
export async function getActiveHirePackages(): Promise<HirePackage[]> {
  return [];
}
