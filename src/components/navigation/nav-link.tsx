"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Whether `href` is the current route. With `matchNested`, child routes
 * count too (/work/slug highlights /work); "/" only ever matches itself.
 */
export function isNavActive(pathname: string, href: string, matchNested = true): boolean {
  const target = href.split(/[?#]/)[0] || "/";
  return pathname === target || (matchNested && target !== "/" && pathname.startsWith(`${target}/`));
}

interface NavLinkProps extends ComponentProps<typeof Link> {
  /** Match nested routes too (e.g. /work/slug highlights /work). */
  matchNested?: boolean;
}

/**
 * Navigation item standard: muted at rest, full ink on hover, champagne dot
 * + aria-current when active.
 */
export function NavLink({ href, matchNested = true, className, children, ...props }: NavLinkProps) {
  const pathname = usePathname();
  const target = typeof href === "string" ? href : (href.pathname ?? "");
  const isActive = isNavActive(pathname, target, matchNested);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "type-nav relative inline-flex items-center gap-2 rounded-full px-3 py-2 text-ink-secondary transition-colors duration-(--duration-fast) hover:text-ink",
        "aria-[current=page]:text-ink",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          "size-1 rounded-full bg-champagne transition-[opacity,scale] duration-(--duration-base) ease-out",
          isActive ? "scale-100 opacity-100" : "scale-0 opacity-0",
        )}
      />
      {children}
    </Link>
  );
}
