import { renderShareCard, shareCardSize } from "@/features/branding/share-card";

/**
 * Generated social sharing card, used whenever no custom sharing image is
 * published (an uploaded og_image_url in the root metadata overrides this).
 * See features/branding/share-card.tsx.
 */
export const alt = "Brand card";
export const size = shareCardSize;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return renderShareCard();
}
