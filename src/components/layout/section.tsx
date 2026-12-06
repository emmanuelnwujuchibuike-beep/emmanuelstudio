import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

interface SectionProps extends ComponentProps<"section"> {
  spacing?: "default" | "compact" | "none";
  /** Flip to the warm ivory "paper" token scope. */
  surface?: "dark" | "light";
}

/** Vertical rhythm for page sections. Pair with <Container> inside. */
export function Section({
  spacing = "default",
  surface = "dark",
  className,
  ...props
}: SectionProps) {
  return (
    <section
      data-surface={surface === "light" ? "light" : undefined}
      className={cn(
        "relative",
        spacing === "default" && "py-section",
        spacing === "compact" && "py-section-sm",
        className,
      )}
      {...props}
    />
  );
}

/** Small mono label above a section heading: "01 — Capabilities". */
export function Eyebrow({
  index,
  className,
  children,
  ...props
}: ComponentProps<"p"> & { index?: string }) {
  return (
    <p className={cn("type-label flex items-center gap-3 text-ink-muted", className)} {...props}>
      {index ? <span className="text-champagne">{index}</span> : null}
      {index ? <span aria-hidden className="h-px w-8 bg-line-strong" /> : null}
      {children}
    </p>
  );
}
