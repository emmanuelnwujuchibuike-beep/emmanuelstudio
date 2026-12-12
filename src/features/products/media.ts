import type { StaticImageData } from "next/image";
import clothingStore from "@/features/projects/media/clothing-store.webp";
import hushlessCover from "@/features/projects/media/hushless-cover.webp";
import hushlessLook from "@/features/projects/media/hushless-look.webp";
import rodoCover from "@/features/projects/media/rodo-cover.webp";
import rodoLogo from "@/features/projects/media/rodo-logo.webp";
import rodoSite from "@/features/projects/media/rodo-site.webp";
import rodoTable from "@/features/projects/media/rodo-table.webp";
import frenzsaveCover from "@/features/projects/media/frenzsave-cover.webp";

/**
 * Pictures an offering can use by key (products.cover_key, product_media.media_key).
 * They are the site's own portfolio pictures, so they ship optimised with the
 * build; uploads (product_media.path) come from storage instead.
 */
export const catalogueMedia: Record<string, { image: StaticImageData; alt: string }> = {
  "rodo-site": { image: rodoSite, alt: "The Rodo restaurant website on a laptop" },
  "rodo-cover": { image: rodoCover, alt: "A bowl of rice with plantain and grilled skewers, from the Rodo film" },
  "rodo-table": { image: rodoTable, alt: "A laid table from the Rodo film" },
  "rodo-logo": { image: rodoLogo, alt: "The Rodo restaurant logo" },
  "hushless-cover": { image: hushlessCover, alt: "Hushless clothing: the T-shirt, trousers and hoodie on posters" },
  "hushless-look": { image: hushlessLook, alt: "A Hushless garment under a single lamp" },
  "clothing-store": { image: clothingStore, alt: "An online clothing store on a laptop" },
  "frenzsave-cover": { image: frenzsaveCover, alt: "The FrenzSave promotional film" },
};

export function mediaFor(key: string | null) {
  return key ? (catalogueMedia[key] ?? null) : null;
}
