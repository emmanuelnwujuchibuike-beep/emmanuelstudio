"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { BrandIdentity } from "../../types";
import { getBrandContactEmail, getBrandInitials, getBrandSocialLinks } from "../../utils";
import { BrandMark } from "../brand-mark";

const tabs = [
  { id: "navigation", label: "Navigation" },
  { id: "homepage", label: "Homepage" },
  { id: "footer", label: "Footer" },
  { id: "social", label: "Social" },
] as const;

type TabId = (typeof tabs)[number]["id"];

/**
 * Live preview of the unsaved brand. Purely presentational: it renders the
 * same BrandMark and helpers the real site uses, so what the admin sees is
 * how the identity will be applied. The stage is warm ivory; the site
 * previews inside it are dark, like the site itself.
 */
export function BrandPreview({ brand, siteHost }: { brand: BrandIdentity; siteHost: string }) {
  const [active, setActive] = useState<TabId>("navigation");
  const baseId = useId();

  return (
    <div data-surface="light" className="flex flex-col gap-5 rounded-xl border border-line p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="type-label text-ink-muted">Live preview</p>
        <span className="type-meta inline-flex items-center gap-1.5 text-ink-muted">
          <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-success" />
          Updates as you type
        </span>
      </div>

      <div role="tablist" aria-label="Preview type" className="grid grid-cols-4 gap-1 rounded-full bg-surface-overlay p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`${baseId}-${tab.id}-tab`}
            aria-selected={active === tab.id}
            aria-controls={`${baseId}-${tab.id}-panel`}
            onClick={() => setActive(tab.id)}
            className={cn(
              "type-body-sm rounded-full px-1 py-1.5 font-medium transition-colors duration-(--duration-fast) max-sm:text-[0.75rem]",
              active === tab.id ? "bg-surface-raised text-ink shadow-sm" : "text-ink-secondary hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${baseId}-${active}-panel`}
        aria-labelledby={`${baseId}-${active}-tab`}
      >
        {active === "navigation" ? <NavigationPreview brand={brand} siteHost={siteHost} /> : null}
        {active === "homepage" ? <HomepagePreview brand={brand} /> : null}
        {active === "footer" ? <FooterPreview brand={brand} /> : null}
        {active === "social" ? <SocialPreview brand={brand} siteHost={siteHost} /> : null}
      </div>
    </div>
  );
}

/** Minimal browser chrome around a dark site preview. */
function SiteFrame({ children, siteHost, title }: { children: ReactNode; siteHost: string; title?: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line-strong shadow-md">
      <div className="flex items-center gap-2 border-b border-line bg-surface-overlay px-3 py-2">
        <span aria-hidden className="flex gap-1">
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
          <span className="size-2 rounded-full bg-line-strong" />
        </span>
        {title ?? null}
        <span className="type-meta ml-auto truncate text-ink-muted">{siteHost}</span>
      </div>
      <div data-surface="dark">{children}</div>
    </div>
  );
}

function NavigationPreview({ brand, siteHost }: { brand: BrandIdentity; siteHost: string }) {
  return (
    <div className="flex flex-col gap-4">
      <SiteFrame
        siteHost={siteHost}
        title={
          <span className="flex min-w-0 items-center gap-1.5 rounded-sm bg-surface-raised px-2 py-1">
            <Favicon brand={brand} />
            <span className="type-meta max-w-36 truncate text-ink-secondary">
              {brand.seo.title ?? `${brand.brandName} — ${brand.tagline}`}
            </span>
          </span>
        }
      >
        <div className="flex items-center justify-between gap-3 px-4 py-4">
          <BrandMark brand={brand} size="sm" />
          <div className="flex items-center gap-3">
            <span className="hidden gap-3 text-[0.6875rem] text-ink-secondary min-[420px]:flex">
              <span>Work</span>
              <span>Services</span>
              <span>About</span>
            </span>
            <span className="rounded-full bg-action px-2.5 py-1 text-[0.6875rem] font-medium text-action-ink">
              Contact
            </span>
          </div>
        </div>
        <div className="h-16 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--accent-violet)_16%,transparent),transparent_70%)]" />
      </SiteFrame>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center justify-center rounded-md border border-line-strong bg-[var(--es-black)] p-4">
          <span data-surface="dark">
            <BrandMark brand={brand} background="dark" size="sm" />
          </span>
        </div>
        <div className="flex items-center justify-center rounded-md border border-line-strong bg-surface-raised p-4">
          <BrandMark brand={brand} background="light" size="sm" />
        </div>
      </div>
      <p className="type-meta text-ink-muted">Header on dark · mark on dark and light backgrounds</p>
    </div>
  );
}

function HomepagePreview({ brand }: { brand: BrandIdentity }) {
  return (
    <SiteFrame siteHost="Homepage">
      <div className="flex flex-col gap-4 px-5 py-8">
        <div className="flex items-center gap-3">
          <Avatar brand={brand} className="size-10" />
          <p className="type-label text-ink-muted">{brand.professionalTitle ?? brand.tagline}</p>
        </div>
        <p className="text-[1.75rem] leading-[1.02] font-medium tracking-[-0.035em] text-ink">
          {brand.brandName}
          <span className="block font-light text-ink-secondary">{brand.tagline}</span>
        </p>
        <p className="text-[0.8125rem] leading-relaxed text-ink-secondary">{brand.shortDescription}</p>
        <div className="flex gap-2">
          <span className="rounded-full bg-action px-3 py-1.5 text-[0.6875rem] font-medium text-action-ink">
            Start a project
          </span>
          <span className="rounded-full border border-line-strong px-3 py-1.5 text-[0.6875rem] text-ink">
            View work
          </span>
        </div>
      </div>
    </SiteFrame>
  );
}

function FooterPreview({ brand }: { brand: BrandIdentity }) {
  const email = getBrandContactEmail(brand);
  const socials = getBrandSocialLinks(brand);
  const year = new Date().getFullYear();

  return (
    <SiteFrame siteHost="Footer">
      <div className="flex flex-col gap-5 px-5 py-6">
        <div className="flex flex-col gap-2">
          <BrandMark brand={brand} size="sm" />
          <p className="max-w-[34ch] text-[0.75rem] leading-relaxed text-ink-secondary">
            {brand.shortDescription}
          </p>
        </div>
        <ul className="flex flex-col gap-1.5 text-[0.75rem] text-ink-secondary">
          {email ? (
            <li className="flex items-center gap-2">
              <Mail className="size-3.5 text-ink-muted" aria-hidden /> {email}
            </li>
          ) : null}
          {brand.contact.phone ? (
            <li className="flex items-center gap-2">
              <Phone className="size-3.5 text-ink-muted" aria-hidden /> {brand.contact.phone}
            </li>
          ) : null}
          {brand.contact.location ? (
            <li className="flex items-center gap-2">
              <MapPin className="size-3.5 text-ink-muted" aria-hidden /> {brand.contact.location}
            </li>
          ) : null}
          {!email && !brand.contact.phone && !brand.contact.location ? (
            <li className="text-ink-muted italic">Add contact details to show them here.</li>
          ) : null}
        </ul>
        {socials.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {socials.map((s) => (
              <li key={s.platform} className="rounded-full border border-line-strong px-2.5 py-1 text-[0.6875rem] text-ink-secondary">
                {s.label}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex justify-between gap-3 border-t border-line pt-4 text-[0.6875rem] text-ink-muted">
          <span>
            © {year} {brand.studioName ?? brand.brandName}
          </span>
          <span>{brand.contact.website ? hostOf(brand.contact.website) : ""}</span>
        </div>
      </div>
    </SiteFrame>
  );
}

function SocialPreview({ brand, siteHost }: { brand: BrandIdentity; siteHost: string }) {
  const title = brand.seo.title ?? `${brand.brandName} — ${brand.tagline}`;
  const description = brand.seo.description ?? brand.shortDescription;

  return (
    <div className="flex flex-col gap-4">
      <article className="overflow-hidden rounded-lg border border-line-strong bg-surface-raised shadow-md">
        {brand.assets.ogImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.assets.ogImage} alt="" className="aspect-[1200/630] w-full object-cover" />
        ) : (
          <GeneratedCard brand={brand} />
        )}
        <div className="flex flex-col gap-1 border-t border-line px-4 py-3">
          <span className="type-meta text-ink-muted uppercase">{siteHost}</span>
          <p className="line-clamp-2 text-[0.875rem] font-semibold text-ink">{title}</p>
          <p className="line-clamp-2 text-[0.8125rem] text-ink-secondary">{description}</p>
        </div>
      </article>
      <p className="type-meta text-ink-muted">
        {brand.assets.ogImage
          ? "Custom sharing image."
          : "No sharing image uploaded — a branded card is generated automatically."}{" "}
        Exact layout varies by platform.
      </p>
    </div>
  );
}

/** Mirrors the generated app/opengraph-image.tsx card. */
function GeneratedCard({ brand }: { brand: BrandIdentity }) {
  return (
    <div
      data-surface="dark"
      className="relative flex aspect-[1200/630] w-full flex-col justify-between overflow-hidden p-[6%]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,color-mix(in_oklab,var(--accent-violet)_28%,transparent),transparent_60%)]" />
      <span className="relative flex items-center gap-2 text-[0.625rem] tracking-[0.14em] text-ink-muted uppercase">
        <span className="size-1.5 rounded-full bg-champagne" /> {brand.professionalTitle ?? brand.studioName ?? ""}
      </span>
      <span className="relative flex flex-col">
        <span className="text-[1.5rem] leading-none font-medium tracking-[-0.03em] text-ink">{brand.brandName}</span>
        <span className="mt-1 text-[0.8125rem] font-light text-ink-secondary">{brand.tagline}</span>
      </span>
    </div>
  );
}

function Favicon({ brand }: { brand: BrandIdentity }) {
  return brand.assets.favicon ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={brand.assets.favicon} alt="" className="size-3.5 shrink-0 rounded-[3px] object-contain" />
  ) : (
    <span aria-hidden className="size-3.5 shrink-0 rounded-[3px] bg-champagne" />
  );
}

function Avatar({ brand, className }: { brand: BrandIdentity; className?: string }) {
  return brand.assets.profileImage ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={brand.assets.profileImage} alt="" className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface-raised text-[0.75rem] font-medium text-champagne",
        className,
      )}
    >
      {getBrandInitials(brand)}
    </span>
  );
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

