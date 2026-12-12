import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * A titled section of a long page: the title in a narrow column, the content
 * beside it, separated by a hairline. Used by case studies and service pages.
 */
export function Chapter({ title, id, children, className }: { title: ReactNode; id?: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cn("grid scroll-mt-28 gap-x-8 gap-y-4 border-t border-line py-8 lg:grid-cols-12 lg:py-10", className)}>
      <h2 className="font-heading text-[clamp(1.5rem,1.2rem+1vw,2.25rem)] leading-tight font-light tracking-[-0.02em] lg:col-span-4">{title}</h2>
      <div className="min-w-0 lg:col-span-8">{children}</div>
    </section>
  );
}
