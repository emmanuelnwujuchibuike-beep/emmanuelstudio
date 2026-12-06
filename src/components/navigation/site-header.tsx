import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import { primaryCta, primaryNav } from "@/config/navigation";
import { BrandMark, type BrandIdentity } from "@/features/branding";
import { MobileMenu } from "./mobile-menu";
import { NavLink } from "./nav-link";

/**
 * Global public header (Server Component). Only the nav links (active
 * state), the mobile menu and nothing else ship JavaScript.
 *
 * - Sticky, in normal flow: it reserves its own height, so nothing jumps.
 * - Transparent at the top of the page; gains a quiet surface and hairline
 *   once the page scrolls (driven by `html[data-scrolled]`, see ScrollState).
 * - Anchored during page transitions (`view-transition-name: site-header`)
 *   so only the content below it changes.
 * - Desktop links from `lg`; below that, the dedicated mobile menu.
 */
export function SiteHeader({ brand }: { brand: BrandIdentity }) {
  return (
    <header
      className={
        "site-header sticky top-0 z-(--z-header) pt-[env(safe-area-inset-top)] " +
        "border-b border-transparent transition-[background-color,border-color,backdrop-filter] duration-(--duration-base) ease-out " +
        "in-data-scrolled:border-line in-data-scrolled:bg-canvas/80 in-data-scrolled:backdrop-blur-md in-data-scrolled:backdrop-saturate-150"
      }
    >
      <Container className="flex h-(--header-height) items-center justify-between gap-6">
        <Link
          href="/"
          aria-label={`${brand.brandName} — home`}
          className="-mx-1 min-w-0 shrink rounded-sm px-1 py-1 transition-opacity duration-(--duration-fast) hover:opacity-80"
        >
          <BrandMark brand={brand} size="sm" className="lg:[&_img]:h-7 lg:[&>span:last-child]:text-base" />
        </Link>

        <nav aria-label="Main" data-nav="desktop" className="hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-2">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href} matchNested={item.href !== "/"}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <ButtonLink
            href={primaryCta.href}
            size="sm"
            data-cta=""
            className="hidden md:inline-flex"
            iconRight={
              <ArrowUpRight
                className="size-3.5 transition-transform duration-(--duration-fast) group-hover/button:translate-x-0.5 group-hover/button:-translate-y-0.5"
                aria-hidden
              />
            }
          >
            {primaryCta.label}
          </ButtonLink>
          <div className="lg:hidden">
            <MobileMenu items={primaryNav} cta={primaryCta} />
          </div>
        </div>
      </Container>
    </header>
  );
}
