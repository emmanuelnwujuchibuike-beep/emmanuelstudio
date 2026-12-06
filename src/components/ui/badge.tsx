import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "violet" | "electric" | "champagne" | "success" | "warning" | "danger";

const tones: Record<BadgeTone, string> = {
  neutral: "text-ink-secondary border-line-strong",
  violet: "text-violet-soft border-violet/40 bg-violet/10",
  electric: "text-electric-soft border-electric/40 bg-electric/10",
  champagne: "text-champagne border-champagne/40 bg-champagne/10",
  success: "text-success border-success/40 bg-success/10",
  warning: "text-warning border-warning/40 bg-warning/10",
  danger: "text-danger border-danger/40 bg-danger/10",
};

interface BadgeProps extends ComponentProps<"span"> {
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({ tone = "neutral", dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "type-label inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5",
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot ? <span aria-hidden className="size-1.5 rounded-full bg-current" /> : null}
      {children}
    </span>
  );
}
