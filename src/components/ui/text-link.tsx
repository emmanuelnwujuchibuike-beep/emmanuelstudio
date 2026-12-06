import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type TextLinkVariant = "underline" | "subtle" | "arrow";

const variants: Record<TextLinkVariant, string> = {
  // Animated underline drawn from the left.
  underline:
    "text-ink bg-[linear-gradient(currentColor,currentColor)] bg-no-repeat bg-[length:100%_1px] bg-[position:0_100%] " +
    "hover:bg-[length:0%_1px] hover:bg-[position:100%_100%] transition-[background-size] duration-(--duration-base) ease-out",
  subtle: "text-ink-secondary hover:text-ink transition-colors duration-(--duration-fast)",
  arrow:
    "group inline-flex items-center gap-1.5 text-ink hover:text-champagne transition-colors duration-(--duration-fast)",
};

interface TextLinkProps extends ComponentProps<typeof Link> {
  variant?: TextLinkVariant;
  /** Opens in a new tab with safe rel attributes and an SR hint. */
  external?: boolean;
}

export function TextLink({
  variant = "underline",
  external = false,
  className,
  children,
  ...props
}: TextLinkProps) {
  const externalProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
  return (
    <Link className={cn("rounded-xs", variants[variant], className)} {...externalProps} {...props}>
      {children}
      {variant === "arrow" ? (
        <span aria-hidden className="transition-transform duration-(--duration-fast) group-hover:translate-x-0.5">
          →
        </span>
      ) : null}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </Link>
  );
}
