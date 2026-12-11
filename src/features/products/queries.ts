import "server-only";

import type { ProductSummary } from "./types";

/** Featured products. Part 07 queries the catalogue here; empty until then. */
export async function getFeaturedProducts(): Promise<ProductSummary[]> {
  return [];
}
