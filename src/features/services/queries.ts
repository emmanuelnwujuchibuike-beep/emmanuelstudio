import "server-only";

import { serviceGroups } from "./catalogue";
import type { ServiceGroup } from "./types";

/** Service categories for public pages. Part 09 queries the database here. */
export async function getServiceGroups(): Promise<ServiceGroup[]> {
  return serviceGroups;
}
