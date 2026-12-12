import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import type { SiteNavigation } from "@/features/content/navigation";
import { BrandMark, getBrandContactEmail, getBrandInitials, getBrandSocialLinks, type BrandIdentity } from "@/features/branding";
import { MobileMenu } from "./mobile-menu";
import { HeaderTone } from "./header-tone";
import { NavLink } from "./nav-link";
import { ThemeSwitch } from "./theme-toggle";

/**
 * Global public header (Server Component). Only the nav links (active
 * state), the mobile menu and nothing else ship JavaScript.
 *
 * - Sticky, in normal flow: it reserves its own height, so nothing jumps.
 * - Always transparent. Once the page scrolls, a clear blur (no colour) keeps
 *   its text readable, and the text turns light or dark to suit the section
 *   beneath it (see HeaderTone).
 * - Anchored during page transitions (`view-transition-name: site-header`)
 *   so only the content below it changes.
 * - Desktop links from `lg`; below that, the dedicated mobile menu.
 */
export function SiteHeader({ brand, navigation }: { brand: BrandIdentity; navigation: SiteNavigation }) {
  const { primary: primaryNav, mobile: mobileNav, cta: primaryCta, hire: hireCta } = navigation;
  return (
    <header
      className={
        "site-header sticky top-0 z-(--z-header) pt-[env(safe-area-inset-top)] " +
        "border-b border-transparent text-ink transition-colors duration-(--duration-base) ease-out"
      }
    >
      <HeaderTone />
      <Container className="flex h-(--header-height) items-center justify-between gap-6">
        <Link
          href="/"
          aria-label={`${getBrandInitials(brand)}, ${brand.brandName} — home`}
          className="-mx-1 min-w-0 shrink rounded-sm px-1 py-1 transition-opacity duration-(--duration-fast) hover:opacity-80"
        >
          <BrandMark brand={brand} size="sm" initials className="[&>span:last-child]:text-xl lg:[&_img]:h-7 lg:[&>span:last-child]:text-[1.375rem]" />
        </Link>

        <nav aria-label="Main" data-nav="desktop" className="hidden lg:block">
          <ul className="flex items-center gap-1 xl:gap-2">
            {primaryNav.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href} matchNested>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden lg:block">
            <ThemeSwitch />
          </div>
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
          <ButtonLink href={hireCta.href} size="sm" variant="secondary" data-cta="hire" className="lg:hidden">
            {hireCta.label}
          </ButtonLink>
          <div className="lg:hidden">
            <MobileMenu
              logo={<BrandMark brand={brand} size="sm" initials className="[&>span:last-child]:text-xl" />}
              brandName={`${getBrandInitials(brand)}, ${brand.brandName}`}
              email={getBrandContactEmail(brand)}
              socials={getBrandSocialLinks(brand)}
              items={mobileNav}
              cta={primaryCta}
            />
          </div>
        </div>
      </Container>
    </header>
  );
}
