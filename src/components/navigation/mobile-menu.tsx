"use client";

import { ArrowUpRight, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { buttonStyles } from "@/components/ui/button";
import type { NavItem } from "@/config/navigation";
import { BrandMark, getBrandContactEmail, getBrandSocialLinks, useBrand } from "@/features/branding";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { isNavActive } from "./nav-link";

interface MobileMenuProps {
  items: readonly NavItem[];
  cta: NavItem;
}

/**
 * Full-screen navigation for small screens (below `lg`).
 *
 * Built on the native <dialog> opened with showModal(), which provides the
 * focus trap, inert background, top-layer stacking and Escape-to-close.
 * Background scrolling is locked in CSS (`html:has(.mobile-nav[open])`) and
 * released automatically on close. Enter/exit motion is CSS only and is
 * neutralised for reduced-motion users. The menu closes on link selection,
 * on any route change (including Back), and if the viewport grows to
 * desktop width.
 */
export function MobileMenu({ items, cta }: MobileMenuProps) {
  const brand = useBrand();
  const pathname = usePathname();
  const isDesktop = useMediaQuery("(min-width: 64rem)");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const [open, setOpen] = useState(false);

  // Close on route change / when the desktop navigation takes over.
  // (State adjusted during render — React's recommended pattern over effects.)
  const [renderedPath, setRenderedPath] = useState(pathname);
  if (pathname !== renderedPath) {
    setRenderedPath(pathname);
    if (open) setOpen(false);
  }
  if (isDesktop && open) setOpen(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const email = getBrandContactEmail(brand);
  const socials = getBrandSocialLinks(brand);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={dialogId}
        className="group/menu -mr-2 inline-flex size-11 items-center justify-center rounded-full text-ink transition-colors duration-(--duration-fast) hover:bg-surface-raised/70"
      >
        <span className="sr-only">Open menu</span>
        <span aria-hidden className="flex w-5 flex-col items-end gap-[5px]">
          <span className="h-px w-5 bg-current" />
          <span className="h-px w-3.5 bg-current transition-[width] duration-(--duration-fast) ease-out group-hover/menu:w-5" />
        </span>
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        aria-label="Site menu"
        onClose={close}
        className="mobile-nav fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-canvas p-0 text-ink"
      >
        {/* Same faint light pool as the page, so the menu feels part of it. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--accent-violet)_12%,transparent)_0%,transparent_65%)]"
        />

        <div className="relative flex min-h-full flex-col pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Mirrors the header bar so the logo and the button don't move. */}
          <div className="flex h-(--header-height) shrink-0 items-center justify-between gap-6 px-gutter">
            <Link href="/" onClick={close} className="min-w-0 rounded-sm" aria-label={`${brand.brandName} — home`}>
              <BrandMark brand={brand} size="sm" />
            </Link>
            <button
              type="button"
              onClick={close}
              autoFocus
              className="-mr-2 inline-flex size-11 items-center justify-center rounded-full text-ink transition-colors duration-(--duration-fast) hover:bg-surface-raised/70"
            >
              <X className="size-5" strokeWidth={1.5} aria-hidden />
              <span className="sr-only">Close menu</span>
            </button>
          </div>

          <nav aria-label="Main" data-nav="mobile" className="flex-1 px-gutter pt-[clamp(1.5rem,6vh,3.5rem)]">
            <ol className="flex flex-col">
              {items.map((item, index) => {
                const active = isNavActive(pathname, item.href);
                return (
                  <li
                    key={item.href}
                    className="mobile-nav-item border-b border-line first:border-t"
                    style={{ "--i": index } as React.CSSProperties}
                  >
                    <Link
                      href={item.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className="group/item flex items-baseline gap-4 py-[clamp(0.85rem,2.4vh,1.25rem)] outline-offset-[-2px]"
                    >
                      <span className="type-meta w-6 shrink-0 text-ink-muted group-aria-[current=page]/item:text-champagne">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="text-[clamp(1.75rem,1.2rem+3.2vw,2.5rem)] leading-none font-medium tracking-(--tracking-heading) text-ink-secondary transition-colors duration-(--duration-fast) group-hover/item:text-ink group-aria-[current=page]/item:text-ink">
                          {item.label}
                        </span>
                        {item.description ? (
                          <span className="type-body-sm text-ink-muted max-[359px]:sr-only">{item.description}</span>
                        ) : null}
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "size-1.5 shrink-0 self-center rounded-full bg-champagne transition-opacity",
                          active ? "opacity-100" : "opacity-0",
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div
            className="mobile-nav-item flex flex-col gap-6 px-gutter pt-10"
            style={{ "--i": items.length } as React.CSSProperties}
          >
            <Link href={cta.href} onClick={close} className={buttonStyles({ size: "lg", className: "w-full" })}>
              {cta.label}
              <ArrowUpRight className="size-4" aria-hidden />
            </Link>

            {email || socials.length ? (
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                {email ? (
                  <a href={`mailto:${email}`} className="type-body-sm truncate text-ink-secondary transition-colors hover:text-ink">
                    {email}
                  </a>
                ) : null}
                {socials.length ? (
                  <ul className="flex flex-wrap gap-x-4 gap-y-2">
                    {socials.map((social) => (
                      <li key={social.platform}>
                        <a
                          href={social.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="type-body-sm text-ink-muted transition-colors hover:text-ink"
                        >
                          {social.label}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </dialog>
    </>
  );
}
