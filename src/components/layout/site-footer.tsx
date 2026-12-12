import { ArrowUpRight } from "lucide-react";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import type { SiteNavigation } from "@/features/content/navigation";
import {
  BrandMark,
  getBrandContactEmail,
  getBrandSocialLinks,
  getWhatsAppUrl,
  type BrandIdentity,
} from "@/features/branding";
import { Container } from "./container";

/**
 * Current year in the brand's time zone. Cached (refreshed daily) so the
 * footer stays part of the static shell instead of making pages dynamic.
 */
async function getCurrentYear(timeZone: string): Promise<string> {
  "use cache";
  cacheLife("days");
  return new Intl.DateTimeFormat("en", { year: "numeric", timeZone }).format(new Date());
}

const linkStyles =
  "type-body-sm rounded-xs text-ink-secondary transition-colors duration-(--duration-fast) hover:text-ink";

/**
 * Global public footer (Server Component, no client JavaScript).
 * Every identity detail comes from the published brand. Contact methods and
 * social profiles that aren't configured are left out entirely, never
 * rendered as empty or broken links.
 */
export async function SiteFooter({ brand, navigation }: { brand: BrandIdentity; navigation: SiteNavigation }) {
  const { footerColumns, legal: legalNav, cta: primaryCta } = navigation;
  const year = await getCurrentYear(brand.regional.timezone);
  const email = getBrandContactEmail(brand);
  const whatsapp = getWhatsAppUrl(brand);
  const phone = brand.contact.phone;
  const socials = getBrandSocialLinks(brand);
  const hasContact = Boolean(email || phone || whatsapp || brand.contact.location);
  const owner = brand.studioName ?? brand.brandName;

  return (
    <footer className="relative mt-auto border-t border-line">
      <Container className="flex flex-col gap-16 pt-section-sm pb-[max(2rem,env(safe-area-inset-bottom))]">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Identity */}
          <div className="flex flex-col items-start gap-6 lg:col-span-5 lg:pr-12">
            <Link href="/" aria-label={`${brand.brandName} — home`} className="rounded-sm">
              <BrandMark brand={brand} size="md" />
            </Link>
            <p className="type-body max-w-[42ch] text-ink-secondary">{brand.shortDescription}</p>
            <ButtonLink
              href={primaryCta.href}
              variant="secondary"
              size="sm"
              iconRight={<ArrowUpRight className="size-3.5" aria-hidden />}
            >
              {primaryCta.label}
            </ButtonLink>
          </div>

          {/* Link columns */}
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:col-span-7">
            {footerColumns.map((column, index) => (
              // On phones the first (longest) column spans both rows, so the
              // other two stack beside it instead of leaving an orphan row.
              <div key={column.title} className={`flex flex-col gap-4 ${index === 0 ? "row-span-2 sm:row-span-1" : ""}`}>
                <h2 className="type-label text-ink-muted">{column.title}</h2>
                <ul className="flex flex-col gap-3">
                  {column.links.map((link) => (
                    <li key={`${column.title}-${link.href}-${link.label}`}>
                      <Link href={link.href} className={linkStyles}>
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {hasContact || socials.length ? (
          <div className="grid gap-10 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {hasContact ? (
              <div className="flex flex-col gap-4 lg:col-span-5">
                <h2 className="type-label text-ink-muted">Contact</h2>
                <address className="flex flex-col gap-3 not-italic">
                  {email ? (
                    <a href={`mailto:${email}`} className={`${linkStyles} break-all`}>
                      {email}
                    </a>
                  ) : null}
                  {phone ? (
                    <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={linkStyles}>
                      {phone}
                    </a>
                  ) : null}
                  {whatsapp ? (
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={linkStyles}>
                      WhatsApp<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  ) : null}
                  {brand.contact.location ? (
                    <span className="type-body-sm text-ink-muted">{brand.contact.location}</span>
                  ) : null}
                </address>
              </div>
            ) : null}

            {socials.length ? (
              <div className="flex flex-col gap-4 lg:col-span-7">
                <h2 className="type-label text-ink-muted">Elsewhere</h2>
                <ul className="flex flex-wrap gap-x-6 gap-y-3">
                  {socials.map((social) => (
                    <li key={social.platform}>
                      <a
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${linkStyles} group inline-flex items-center gap-1`}
                      >
                        {social.label}
                        <ArrowUpRight
                          className="size-3 opacity-50 transition-[opacity,translate] duration-(--duration-fast) group-hover:translate-x-px group-hover:-translate-y-px group-hover:opacity-100"
                          aria-hidden
                        />
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="type-meta text-ink-muted">
            © {year} {owner}. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {legalNav.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="type-meta rounded-xs text-ink-muted transition-colors hover:text-ink">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
