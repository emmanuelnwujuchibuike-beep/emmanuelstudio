import { cloneElement, isValidElement, useId, type ReactElement } from "react";
import { cn } from "@/lib/utils";

interface TooltipProps {
  content: string;
  /** A single focusable element (button, link) so keyboard users get it too. */
  children: ReactElement<{ "aria-describedby"?: string }>;
  side?: "top" | "bottom";
  className?: string;
}

/**
 * CSS-only tooltip (zero JS). Shows on hover and keyboard focus; the trigger
 * is linked to the text with aria-describedby. Supplementary text only —
 * never essential information or interactive content.
 */
export function Tooltip({ content, children, side = "top", className }: TooltipProps) {
  const id = useId();
  const trigger = isValidElement(children)
    ? cloneElement(children, { "aria-describedby": id })
    : children;

  return (
    <span className={cn("group/tooltip relative inline-flex", className)}>
      {trigger}
      <span
        role="tooltip"
        id={id}
        className={cn(
          "type-body-sm pointer-events-none absolute left-1/2 z-(--z-overlay) w-max max-w-60 -translate-x-1/2 rounded-sm border border-line-strong bg-surface-overlay px-2.5 py-1.5 text-ink shadow-md",
          "opacity-0 transition-[opacity,translate] duration-(--duration-fast) ease-out",
          "group-hover/tooltip:opacity-100 group-has-focus-visible/tooltip:opacity-100",
          side === "top"
            ? "bottom-full mb-2 translate-y-1 group-hover/tooltip:translate-y-0 group-has-focus-visible/tooltip:translate-y-0"
            : "top-full mt-2 -translate-y-1 group-hover/tooltip:translate-y-0 group-has-focus-visible/tooltip:translate-y-0",
        )}
      >
        {content}
      </span>
    </span>
  );
}
