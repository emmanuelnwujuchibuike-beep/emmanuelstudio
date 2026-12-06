import { ViewTransition, type ReactNode } from "react";

/**
 * Route-level transition, used from `(public)/template.tsx` (which remounts
 * on every public navigation, so the old page exits and the new one enters).
 *
 * Built on React's <ViewTransition> + the browser View Transitions API:
 * - Zero added JavaScript and nothing to block: Next.js navigations are
 *   already transitions, so the browser snapshots old/new and animates
 *   while the new page is live and interactive.
 * - Old page fades out quickly; new page rises in gently (CSS classes
 *   `page-exit` / `page-enter` in globals.css). The header is anchored.
 * - Only <Link>/router navigations animate. Back/Forward, refreshes and the
 *   first load don't — preserving scroll restoration and protecting LCP.
 * - Unsupported browsers simply swap pages instantly. Reduced motion
 *   removes the animation in CSS.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {/* One element so the snapshot is a single box, not every child. */}
      <div className="flex flex-1 flex-col">{children}</div>
    </ViewTransition>
  );
}
