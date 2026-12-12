import "@/styles/products.css";
import "@/styles/services.css";
import "@/styles/work.css";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Chapter } from "@/components/layout/chapter";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { buildPageMetadata, getBrand, getCanonicalBase } from "@/features/branding/server";
import { OfferingRow } from "@/features/products/components/offering-row";
import { getOfferings } from "@/features/products/queries";
import { ProjectCard } from "@/features/projects/components/project-card";
import { getProjects } from "@/features/projects/queries";
import { ServiceVisual } from "@/features/services/components/service-visual";
import { engagements, pathwayOrder, pathways } from "@/features/services/pathways";
import { getService, getServices } from "@/features/services/queries";
import type { PathwayId } from "@/features/services/types";

type Props = PageProps<"/services/[slug]">;

export async function generateStaticParams() {
  // Cache Components needs at least one entry. If the database can't be
  // reached during a build, build anyway: this address simply answers 404.
  const params = (await getServices()).map(({ slug }) => ({ slug }));
  return params.length ? params : [{ slug: "unavailable" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const service = await getService((await params).slug);
  if (!service) return { title: "Service not found" };
  return buildPageMetadata(await getBrand(), {
    title: service.seo.title ?? service.title,
    description: service.seo.description ?? service.summary,
    path: `/services/${service.slug}`,
  });
}

export default async function ServicePage({ params }: Props) {
  const service = await getService((await params).slug);
  if (!service) notFound();

  const [all, projects, offerings, brand] = await Promise.all([getServices(), getProjects(), getOfferings(), getBrand()]);
  const origin = getCanonicalBase(brand).origin;
  const { locale } = brand.regional;
  // Only references that resolve to something published are shown.
  const related = service.projectSlugs.flatMap((slug) => projects.find((p) => p.slug === slug) ?? []);
  const products = service.productSlugs.flatMap((slug) => offerings.find((o) => o.slug === slug) ?? []);
  const index = all.findIndex((s) => s.slug === service.slug);
  const previous = all.length > 1 ? all[(index - 1 + all.length) % all.length]! : null;
  const next = all.length > 1 ? all[(index + 1) % all.length]! : null;
  // Buying goes straight to the service's own catalogue offering when it has one.
  const path = (id: PathwayId) =>
    id === "paid" && products[0] ? { ...pathways.paid, href: `/products/${products[0].slug}`, action: "See prices and packages" } : pathways[id];
  const primary = path(service.primaryPathway);
  const others = pathwayOrder.filter((id) => id !== service.primaryPathway && service.pathways.includes(id));

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(service, origin, brand.brandName) }} />

      <Container className="flex flex-col gap-8 pt-[clamp(1.5rem,1rem+2vw,3rem)] pb-[clamp(2rem,1.5rem+3vw,4rem)]">
        <Link href="/services" className="type-body-sm inline-flex min-h-11 w-fit items-center gap-2 text-ink-secondary transition-colors hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> All services
        </Link>
        <div className="grid gap-x-8 gap-y-6 lg:grid-cols-12 lg:items-end">
          <div className="flex flex-col gap-4 lg:col-span-8">
            <p className="type-label text-ink-muted">
              {service.verb} · {service.situation}
            </p>
            <h1 className="home-title home-statement max-w-[16ch]">{service.title}</h1>
          </div>
          <div className="flex flex-col gap-5 lg:col-span-4">
            <p className="type-body-lg text-ink-secondary">{service.summary}</p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href={primary.href} iconRight={<ArrowUpRight className="size-4" aria-hidden />} data-primary-pathway={service.primaryPathway}>
                {primary.action}
              </ButtonLink>
            </div>
          </div>
        </div>
      </Container>

      {related.length ? (
        <Container>
          <ServiceVisual project={related[0]!} verb={service.verb} sizes="(min-width: 1440px) 1344px, 94vw" priority className="service-hero" />
        </Container>
      ) : null}

      <Container className="pb-section pt-[clamp(2rem,1.5rem+3vw,4rem)]">
        {service.problems.length ? (
          <Chapter title="What it solves">
            <ul className="service-problems" data-problems>
              {service.problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </Chapter>
        ) : null}

        {service.deliverables.length ? (
          <Chapter title="What I can deliver">
            <ul className="grid gap-x-8 sm:grid-cols-2" data-deliverables>
              {service.deliverables.map((d) => (
                <li key={d} className="type-body-lg border-b border-line py-3">
                  {d}
                </li>
              ))}
            </ul>
          </Chapter>
        ) : null}

        {service.capabilities.length ? (
          <Chapter title="Technical scope">
            <ul className="flex flex-wrap gap-2" aria-label="Technical scope">
              {service.capabilities.map((c) => (
                <li key={c} className="type-body-sm rounded-full border border-line-strong px-4 py-2">
                  {c}
                </li>
              ))}
            </ul>
          </Chapter>
        ) : null}

        {service.audiences.length ? (
          <Chapter title="Who it suits">
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {service.audiences.map((a) => (
                <li key={a} className="type-body-lg">
                  {a}
                </li>
              ))}
            </ul>
          </Chapter>
        ) : null}

        {related.length ? (
          <Chapter title="Work that shows it">
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2" data-related-projects>
              {related.slice(0, 4).map((project) => (
                <ProjectCard key={project.id} project={project} scope={`service-${service.slug}`} sizes="(min-width: 1024px) 30vw, 92vw" frameClassName="aspect-[4/3]" />
              ))}
            </div>
          </Chapter>
        ) : null}

        {products.length ? (
          <Chapter title="Projects you can buy" id="paid">
            <p className="type-body pb-4 text-ink-secondary">Defined projects and packages from the catalogue. Each page shows the price, when one is set, and exactly what is included.</p>
            <div className="offering-list" data-products>
              {products.map((o) => (
                <OfferingRow key={o.slug} offering={o} locale={locale} />
              ))}
            </div>
          </Chapter>
        ) : null}

        {service.engagements.length ? (
          <Chapter title="How it can be arranged">
            <dl className="engagement-ledger" data-engagements>
              {service.engagements.map((id) => (
                <div key={id}>
                  <dt className="type-h3">{engagements[id].label}</dt>
                  <dd className="type-body text-ink-secondary">{engagements[id].text}</dd>
                  <dd>
                    <Link href={engagements[id].href} className="type-body-sm inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-champagne">
                      {engagements[id].via} <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </dd>
                </div>
              ))}
            </dl>
          </Chapter>
        ) : null}

        {service.process.length ? (
          <Chapter title="How it works">
            <ol className="service-process" data-process>
              {service.process.map((step, i) => (
                <li key={step.title}>
                  <span className="type-label text-champagne" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="type-h3">{step.title}</h3>
                  <p className="type-body text-ink-secondary">{step.text}</p>
                </li>
              ))}
            </ol>
          </Chapter>
        ) : null}

        {service.faqs.length ? (
          <Chapter title="Questions">
            <div className="service-faqs" data-faqs>
              {service.faqs.map((f) => (
                <details key={f.question}>
                  <summary className="type-h3">{f.question}</summary>
                  <p className="type-body max-w-[60ch] text-ink-secondary">{f.answer}</p>
                </details>
              ))}
            </div>
          </Chapter>
        ) : null}
      </Container>

      <Section surface="light" aria-labelledby="service-next">
        <Container className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="flex flex-col gap-4 lg:col-span-7">
            <h2 id="service-next" className="home-title home-statement max-w-[14ch]">
              Ready when <span className="type-editorial">you are</span>
            </h2>
            <p className="type-body-lg max-w-[48ch] text-ink-secondary">{primary.text}</p>
          </div>
          <div className="flex flex-col gap-4 lg:col-span-5" data-pathways>
            <ButtonLink href={primary.href} size="lg" iconRight={<ArrowUpRight className="size-4" aria-hidden />} className="w-fit">
              {primary.action}
            </ButtonLink>
            {others.map((id) => (
              <Link key={id} href={path(id).href} className="type-body inline-flex min-h-11 w-fit items-center gap-2 border-b border-line-strong transition-colors hover:text-champagne" data-pathway={id}>
                Or {path(id).action.toLowerCase()} <ArrowRight className="size-4" aria-hidden />
              </Link>
            ))}
          </div>
        </Container>
      </Section>

      {previous && next ? (
        <nav aria-label="Other services" className="border-t border-line">
          <Container className="grid sm:grid-cols-2">
            <Link href={`/services/${previous.slug}`} rel="prev" className="group flex min-h-24 flex-col justify-center gap-1 py-6 sm:pr-8">
              <span className="type-body-sm inline-flex items-center gap-2 text-ink-muted">
                <ArrowLeft className="size-4" aria-hidden /> Previous service
              </span>
              <span className="type-h3 transition-colors group-hover:text-champagne">{previous.title}</span>
            </Link>
            <Link
              href={`/services/${next.slug}`}
              rel="next"
              className="group flex min-h-24 flex-col justify-center gap-1 border-t border-line py-6 sm:items-end sm:border-t-0 sm:border-l sm:pl-8 sm:text-right"
            >
              <span className="type-body-sm inline-flex items-center gap-2 text-ink-muted">
                Next service <ArrowRight className="size-4" aria-hidden />
              </span>
              <span className="type-h3 transition-colors group-hover:text-champagne">{next.title}</span>
            </Link>
          </Container>
        </nav>
      ) : null}
    </>
  );
}

/** Structured data: the service, who provides it, the breadcrumb and its questions. Facts only: no ratings or prices. */
function jsonLd(service: Awaited<ReturnType<typeof getService>> & object, origin: string, brandName: string): string {
  const url = `${origin}/services/${service.slug}`;
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: service.title,
      description: service.summary,
      url,
      serviceType: service.title,
      provider: { "@type": "Person", name: brandName, url: origin },
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: service.title,
        itemListElement: service.deliverables.map((d) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: d } })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Services", item: `${origin}/services` },
        { "@type": "ListItem", position: 2, name: service.title, item: url },
      ],
    },
    ...(service.faqs.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: service.faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })),
          },
        ]
      : []),
  ];
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
