import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Fixed, safe-area-aware layer for floating controls (back-to-top today;
 * later e.g. toasts or a chat entry point). The layer itself ignores the
 * pointer, so it never blocks the page; children opt back in.
 */
export function FloatingLayer({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "pointer-events-none fixed right-0 bottom-0 z-(--z-raised) flex flex-col items-end gap-3",
        "pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))]",
        "sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]",
        className,
      )}
    >
      {children}
    </div>
  );
}
