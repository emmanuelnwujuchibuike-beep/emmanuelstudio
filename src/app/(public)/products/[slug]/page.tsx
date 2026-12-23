import "@/styles/products.css";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { StaticImage } from "@/components/ui/static-image";
import { buildPageMetadata, getBrand } from "@/features/branding/server";
import { BundleBuilder } from "@/features/products/components/bundle-builder";
import { enquiryFieldLabels, enquiryHref } from "@/features/products/enquiry";
import { mediaFor } from "@/features/products/media";
import { availabilityText, isOpen, moneyText, priceText } from "@/features/products/pricing";
import { getAudience, getOffering, getOfferings } from "@/features/products/queries";
import type { AudienceStat, Offering, PackageComponent } from "@/features/products/types";
import { ProjectCard } from "@/features/projects/components/project-card";
import { getProjects } from "@/features/projects/queries";

type Props = PageProps<"/products/[slug]">;

export async function generateStaticParams() {
  // Cache Components needs at least one entry. If the database can't be
  // reached during a build, build anyway: this address simply answers 404.
  const params = (await getOfferings()).map(({ slug }) => ({ slug }));
  return params.length ? params : [{ slug: "unavailable" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const offering = await getOffering((await params).slug);
  if (!offering) return { title: "Not found" };
  return buildPageMetadata(await getBrand(), {
    title: offering.name,
    description: offering.summary,
    path: `/products/${offering.slug}`,
  });
}

export default async function OfferingPage({ params }: Props) {
  const offering = await getOffering((await params).slug);
  if (!offering) notFound();

  const [brand, audience, projects] = await Promise.all([getBrand(), getAudience(), getProjects()]);
  const { locale } = brand.regional;
  const examples = offering.exampleSlugs.flatMap((slug) => projects.find((p) => p.slug === slug) ?? []);
  const cover = mediaFor(offering.coverKey);
  const open = isOpen(offering);
  const price = priceText(offering.pricing, locale);
  const bundle = offering.kind === "bundle";
  const included = offering.components.filter((c) => c.inclusion === "included");
  const optional = offering.components.filter((c) => c.inclusion === "optional");
  const promotion = offering.components.find((c) => c.promotion)?.promotion ?? null;
  const lines = bundle && offering.featured && offering.tagline ? offering.tagline.split(/(?<=\.)\s+/) : null;

  return (
    <>
      <Section surface={lines ? "stage" : "dark"} spacing="none" className="overflow-hidden">
        <Container className="flex flex-col gap-8 pt-[clamp(1.5rem,1rem+2vw,3rem)] pb-[clamp(2.5rem,2rem+3vw,5rem)]">
          <Link
            href="/products"
            className="type-body-sm inline-flex min-h-11 w-fit items-center gap-2 text-ink-secondary transition-colors hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden /> All products
          </Link>
          <div className="grid gap-x-10 gap-y-8 lg:grid-cols-12 lg:items-end">
            <div className="flex flex-col gap-5 lg:col-span-8">
              <p className="type-label text-champagne">
                {bundle ? "Package" : (offering.category?.name ?? "Offering")}
              </p>
              {lines ? (
                <h1 className="bundle-title">
                  {lines.map((line, i) => (
                    <span key={line} className={i === lines.length - 1 ? "type-editorial block" : "block"}>
                      {line}
                    </span>
                  ))}
                </h1>
              ) : (
                <h1 className="home-title home-statement">{offering.name}</h1>
              )}
              {lines ? <p className="type-h3">{offering.name}</p> : offering.tagline ? <p className="type-body-lg">{offering.tagline}</p> : null}
              <p className="type-body-lg max-w-[56ch] text-ink-secondary">{offering.summary}</p>
            </div>
            <aside className="offer-panel lg:col-span-4" aria-label="Price and enquiry">
              <PriceBlock offering={offering} locale={locale} />
              {!bundle || !optional.length ? <EnquiryAction slug={offering.slug} open={open} bundle={bundle} /> : null}
              {bundle && optional.length ? (
                <a href="#build-your-package" className="type-body-sm text-ink-secondary underline underline-offset-4 hover:text-ink">
                  Add videos or maintenance below
                </a>
              ) : null}
            </aside>
          </div>
        </Container>
      </Section>

      {cover && !bundle ? (
        <Container>
          <div className="relative aspect-[16/9] overflow-hidden rounded-sm bg-surface">
            <StaticImage src={cover.image} alt={cover.alt} fill loading="eager" fetchPriority="high" sizes="(min-width: 1440px) 1344px, 94vw" className="object-cover" />
          </div>
        </Container>
      ) : null}

      <Container className="flex flex-col pb-section">
        {offering.description ? (
          <Chapter title="Overview">
            <p className="type-body-lg max-w-[60ch]">{offering.description}</p>
          </Chapter>
        ) : null}

        {bundle && included.length ? (
          <Chapter title="What the package includes">
            <ol className="flex flex-col gap-10">
              {included.map((part, i) => (
                <Component key={part.id} part={part} index={i} audience={audience} />
              ))}
            </ol>
          </Chapter>
        ) : offering.included.length ? (
          <Chapter title="What is included">
            <List items={offering.included} />
          </Chapter>
        ) : null}

        {offering.deliverables.length ? (
          <Chapter title="What you receive">
            <List items={offering.deliverables} />
          </Chapter>
        ) : null}

        {offering.process.length ? (
          <Chapter title="How it works">
            <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
              {offering.process.map((step, i) => (
                <li key={step.title} className="flex flex-col gap-1.5">
                  <span className="type-label text-ink-muted">0{i + 1}</span>
                  <span className="type-h3">{step.title}</span>
                  <span className="type-body text-ink-secondary">{step.text}</span>
                </li>
              ))}
            </ol>
          </Chapter>
        ) : null}

        {promotion ? (
          <Chapter title="The promotion">
            <dl className="spec-list">
              <Spec label="Duration">{promotion.durationDays} days</Spec>
              {promotion.placements.map((p) => (
                <Spec key={p.name} label="Placement">
                  {p.name}: {p.description}
                </Spec>
              ))}
              {promotion.formats.length ? <Spec label="Formats">{promotion.formats.join(", ")}</Spec> : null}
              {promotion.targeting.length ? <Spec label="Targeting">{promotion.targeting.join(", ")}</Spec> : null}
              {promotion.requirements.length ? <Spec label="You send">{promotion.requirements.join(", ")}</Spec> : null}
              {promotion.approval ? <Spec label="Approval">{promotion.approval}</Spec> : null}
              {promotion.reporting ? <Spec label="Reporting">{promotion.reporting}</Spec> : null}
            </dl>
            <p className="type-body-sm max-w-[60ch] pt-6 text-ink-muted">
              The promotion is exposure to our platform’s audience. It does not guarantee views, clicks, leads or sales.
            </p>
          </Chapter>
        ) : null}

        {offering.upgrades.length || offering.variants.length ? (
          <Chapter title="Options">
            <ul className="flex flex-col">
              {[...offering.variants, ...offering.upgrades].map((extra) => (
                <li key={extra.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-line py-4">
                  <span className="flex flex-col gap-1">
                    <span className="type-body font-medium">{extra.name}</span>
                    {extra.description ? <span className="type-body-sm text-ink-secondary">{extra.description}</span> : null}
                  </span>
                  <span className="type-body-sm text-ink-secondary">{moneyText(extra.price, locale)}</span>
                </li>
              ))}
            </ul>
          </Chapter>
        ) : null}

        {bundle ? (
          <Chapter title="Build your package" id="build-your-package">
            <div className="max-w-xl">
              <BundleBuilder slug={offering.slug} pricing={offering.pricing} optional={optional} open={open} locale={locale} />
            </div>
          </Chapter>
        ) : null}

        <Chapter title="Terms">
          <dl className="spec-list">
            <Spec label="Price">
              {price.main}
              {price.suffix ? ` ${price.suffix}` : ""}
            </Spec>
            {offering.timeline ? <Spec label="Timeline">{offering.timeline}</Spec> : null}
            {offering.paymentTerms ? <Spec label="Payment">{offering.paymentTerms}</Spec> : null}
            <Spec label="Availability">{open ? availabilityText[offering.availability] : "Not available right now"}</Spec>
            {offering.slotsRemaining !== null ? <Spec label="Places left">{offering.slotsRemaining}</Spec> : null}
          </dl>
          {offering.exclusions.length ? (
            <div className="flex flex-col gap-3 pt-8">
              <p className="type-body-sm text-ink-secondary">Not included</p>
              <List items={offering.exclusions} muted />
            </div>
          ) : null}
        </Chapter>

        {offering.enquiryFields.length ? (
          <Chapter title="What I will ask you">
            <List items={offering.enquiryFields.flatMap((f) => enquiryFieldLabels[f] ?? [])} />
          </Chapter>
        ) : null}

        {offering.faqs.length ? (
          <Chapter title="Questions">
            <div className="flex flex-col">
              {offering.faqs.map((faq) => (
                <details key={faq.question} className="faq border-t border-line">
                  <summary className="type-body flex min-h-14 cursor-pointer items-center justify-between gap-6 py-4 font-medium">
                    {faq.question}
                    <span aria-hidden className="faq-sign" />
                  </summary>
                  <p className="type-body max-w-[60ch] pb-6 text-ink-secondary">{faq.answer}</p>
                </details>
              ))}
            </div>
          </Chapter>
        ) : null}
      </Container>

      {examples.length ? (
        <Section aria-labelledby="examples-title" className="border-t border-line">
          <Container className="flex flex-col gap-[clamp(2rem,1.5rem+2vw,3.5rem)]">
            <div className="flex flex-col gap-3">
              <h2 id="examples-title" className="home-title">
                Examples <span className="type-editorial">of the work</span>
              </h2>
              <p className="type-body text-ink-secondary">Demonstrations are marked: they show the style and quality, not work for a client.</p>
            </div>
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-3">
              {examples.map((project) => (
                <ProjectCard key={project.id} project={project} scope={`${offering.slug}-examples`} sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 92vw" frameClassName="aspect-[4/3]" />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}

      <Section surface="light" aria-labelledby="offering-next">
        <Container className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="offering-next" className="home-title home-statement max-w-[14ch]">
            Want <span className="type-editorial">this?</span>
          </h2>
          {open ? (
            <ButtonLink href={enquiryHref(offering.slug)} size="lg" className="self-start lg:self-auto" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
              Ask for a quote
            </ButtonLink>
          ) : (
            <ButtonLink href="/products" size="lg" variant="secondary" className="self-start lg:self-auto">
              See what is available
            </ButtonLink>
          )}
        </Container>
      </Section>
    </>
  );
}

function PriceBlock({ offering, locale }: { offering: Offering; locale: string }) {
  const price = priceText(offering.pricing, locale);
  return (
    <div className="flex flex-col gap-1">
      <span className="type-body-sm text-ink-secondary">{offering.kind === "bundle" ? "Package price" : "Price"}</span>
      <span className="offer-price">
        {price.main}
        {price.suffix ? <span className="type-body text-ink-secondary"> {price.suffix}</span> : null}
      </span>
      {price.was ? (
        <span className="type-body-sm text-ink-secondary">
          Was <s>{price.was}</s>
        </span>
      ) : null}
      {!price.hasAmount ? (
        <span className="type-body-sm text-ink-secondary">Quoted in writing after a short brief. Nothing is charged online.</span>
      ) : null}
      {offering.pricing?.note ? <span className="type-body-sm text-ink-secondary">{offering.pricing.note}</span> : null}
    </div>
  );
}

function EnquiryAction({ slug, open, bundle }: { slug: string; open: boolean; bundle: boolean }) {
  return open ? (
    <ButtonLink href={enquiryHref(slug)} size="lg" className="w-full justify-center" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
      {bundle ? "Ask about this package" : "Ask for a quote"}
    </ButtonLink>
  ) : (
    <p className="type-body text-ink-secondary">Not taking enquiries right now.</p>
  );
}

function Component({ part, index, audience }: { part: PackageComponent; index: number; audience: AudienceStat[] }) {
  return (
    <li className="grid gap-x-8 gap-y-4 border-t border-line pt-6 lg:grid-cols-12" data-component={part.category}>
      <div className="flex flex-col gap-2 lg:col-span-5">
        <span className="type-label text-ink-muted">0{index + 1}</span>
        <h3 className="type-h2">
          {part.quantity > 1 ? <span className="text-champagne">{part.quantity} × </span> : null}
          {part.name}
        </h3>
        {part.description ? <p className="type-body text-ink-secondary">{part.description}</p> : null}
        {part.linkedSlug ? (
          <Link href={`/products/${part.linkedSlug}`} className="type-body-sm w-fit text-ink-secondary underline underline-offset-4 hover:text-ink">
            About this service
          </Link>
        ) : null}
        {part.category === "promotion" && audience.length ? (
          <div className="flex flex-col gap-1 pt-3">
            {audience.map((stat) => (
              <p key={stat.label} className="flex flex-col">
                <span className="font-heading text-[clamp(2rem,1.6rem+1.6vw,3rem)] leading-none font-bold tracking-[-0.03em]">{stat.value}</span>
                <span className="type-body-sm text-ink-secondary">
                  {stat.label}, as of {new Date(stat.verifiedOn).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
                </span>
              </p>
            ))}
          </div>
        ) : null}
      </div>
      {part.specification.length ? (
        <dl className="spec-list lg:col-span-7">
          {part.specification.map((s) => (
            <Spec key={s.label} label={s.label}>
              {s.value}
            </Spec>
          ))}
        </dl>
      ) : null}
    </li>
  );
}

function Chapter({ title, id, children }: { title: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-28 gap-x-8 gap-y-5 border-t border-line py-[clamp(2rem,1.5rem+2vw,3.5rem)] lg:grid-cols-12">
      <h2 className="type-label text-ink-muted lg:col-span-3 lg:pt-1.5">{title}</h2>
      <div className="lg:col-span-9">{children}</div>
    </section>
  );
}

function Spec({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="spec-row">
      <dt className="type-body-sm text-ink-secondary">{label}</dt>
      <dd className="type-body">{children}</dd>
    </div>
  );
}

function List({ items, muted = false }: { items: string[]; muted?: boolean }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item} className={`type-body flex gap-3 ${muted ? "text-ink-secondary" : ""}`}>
          <span aria-hidden className="mt-[0.6em] h-px w-4 shrink-0 bg-champagne" />
          {item}
        </li>
      ))}
    </ul>
  );
}
