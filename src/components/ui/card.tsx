import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type CardVariant = "solid" | "outline" | "glass" | "feature";

const variants: Record<CardVariant, string> = {
  solid: "bg-surface border border-line shadow-[var(--shadow-inset-top)]",
  outline: "bg-transparent border border-line",
  // Use only over imagery or 3D — glass over flat colour looks cheap.
  glass: "surface-glass",
  // Hairline accent on hover; for highlighted items, not every card.
  feature:
    "bg-surface border border-line shadow-[var(--shadow-inset-top)] hover:border-line-accent transition-colors duration-(--duration-base)",
};

interface CardProps extends ComponentProps<"div"> {
  variant?: CardVariant;
  interactive?: boolean;
}

export function Card({ variant = "solid", interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "relative rounded-lg p-card",
        variants[variant],
        interactive &&
          "transition-[transform,border-color] duration-(--duration-base) ease-out hover:-translate-y-0.5 hover:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mb-component flex flex-col gap-2", className)} {...props} />;
}

export function CardTitle({ className, ...props }: ComponentProps<"h3">) {
  return <h3 className={cn("type-h3 text-ink", className)} {...props} />;
}

export function CardDescription({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("type-body-sm text-ink-secondary", className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-component flex items-center gap-3 border-t border-line pt-component", className)}
      {...props}
    />
  );
}
