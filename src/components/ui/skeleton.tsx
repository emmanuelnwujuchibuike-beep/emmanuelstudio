import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Placeholder block. Give it the final element's dimensions to avoid CLS. */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn(
        "animate-shimmer rounded-sm bg-[linear-gradient(90deg,var(--surface)_0%,var(--surface-overlay)_50%,var(--surface)_100%)] bg-size-[200%_100%]",
        className,
      )}
      {...props}
    />
  );
}
