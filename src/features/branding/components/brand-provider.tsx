"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultBrand } from "../defaults";
import type { BrandIdentity } from "../types";

const BrandContext = createContext<BrandIdentity>(defaultBrand);

/**
 * Makes the published brand available to Client Components. Mounted once in
 * the root layout with the value from `getBrand()`; Server Components should
 * call `getBrand()` directly instead.
 */
export function BrandProvider({ brand, children }: { brand: BrandIdentity; children: ReactNode }) {
  return <BrandContext.Provider value={brand}>{children}</BrandContext.Provider>;
}

export function useBrand(): BrandIdentity {
  return useContext(BrandContext);
}
