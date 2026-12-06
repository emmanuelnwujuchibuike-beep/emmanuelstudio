import "server-only";

/** Server-only brand API. Import from "@/features/branding/server". */
export { BRAND_CACHE_TAG, getBrand, getBrandEditorState, type BrandEditorState } from "./queries";
export { buildPageMetadata, buildRootMetadata, getCanonicalBase } from "./metadata";
