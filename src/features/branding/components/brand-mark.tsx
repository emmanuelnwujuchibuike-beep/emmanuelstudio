import { cn } from "@/lib/utils";
import type { BrandIdentity } from "../types";
import { getBrandInitials, getBrandLogo } from "../utils";

interface BrandMarkProps {
  brand: BrandIdentity;
  /** Background the mark sits on — picks the light or dark logo variant. */
  background?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  /** Show the name next to an uploaded logo too (default: logo only). */
  withName?: boolean;
  /** Where space is tight: the name's initials instead of the name. */
  initials?: boolean;
  className?: string;
}

const heights = { sm: "h-6", md: "h-8", lg: "h-12" };
const textSizes = { sm: "text-[0.9375rem]", md: "text-lg", lg: "text-2xl" };

/**
 * The brand's visual signature: the uploaded logo, or a typographic wordmark
 * built from the brand name. Use everywhere the brand appears (navigation,
 * footer, documents) so a rename or new logo propagates automatically.
 * Pure markup — works in Server and Client Components.
 */
export function BrandMark({
  brand,
  background = "dark",
  size = "md",
  withName = false,
  initials = false,
  className,
}: BrandMarkProps) {
  const logo = getBrandLogo(brand, background);

  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5", className)}>
      {logo ? (
        // Brand assets are remote with unknown intrinsic width; a fixed height
        // with auto width keeps layout stable. Logos are tiny, often SVG.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={logo}
          alt={withName ? "" : brand.brandName}
          className={cn("w-auto max-w-48 object-contain", heights[size])}
          decoding="async"
        />
      ) : (
        <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-champagne" />
      )}
      {!logo || withName ? (
        <span className={cn("truncate font-heading font-bold tracking-[-0.02em] text-ink", textSizes[size])}>
          {initials ? getBrandInitials(brand) : brand.brandName}
        </span>
      ) : null}
    </span>
  );
}
