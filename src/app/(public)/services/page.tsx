import "@/styles/services.css";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Section } from "@/components/layout/section";
import { InPreparation } from "@/components/shared/in-preparation";
import { getBrand, getCanonicalBase } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";
import { Hem } from "@/features/home/visuals/hem";
import { getProjects } from "@/features/projects/queries";
import { ServiceVisual } from "@/features/services/components/service-visual";
import { engagementOrder, engagements, pathways } from "@/features/services/pathways";
import { getServices } from "@/features/services/queries";

const page = {
  title: "Services",
  description: "Websites, SaaS and web applications, e-commerce, mobile apps, commercial motion graphics, improvements to what you already have, and technical consulting.",
  path: "/services",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildManagedMetadata(await getBrand(), page);
}

export default async function ServicesPage() {
  const [services, projects, brand] = await Promise.all([getServices(), getProjects(), getBrand()]);
  const origin = getCanonicalBase(brand).origin;
  const projectFor = (slugs: string[]) => slugs.map((slug) => projects.find((p) => p.slug === slug)).find(Boolean) ?? null;
  const used = new Set(services.flatMap((s) => s.engagements));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Services",
            itemListElement: services.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: `${origin}/services/${s.slug}`, name: s.title })),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <PageHero
        art="services"
        index="04"
        eyebrow="Services"
        title={
          <>
            What I can <span className="type-editorial">build with you</span>
          </>
        }
        lead="Seven kinds of work, from a first website to a long-running platform, a commercial film or a second opinion. Each one leads to the right way to start: buy a defined project, hire me for a period of time, or propose a collaboration."
      >
        <nav aria-label="Ways to work together" className="flex flex-wrap gap-x-6 gap-y-2">
          {(["paid", "hire", "collaborate"] as const).map((id) => (
            <a key={id} href={`#${id}`} className="type-body inline-flex min-h-11 items-center gap-2 text-ink-secondary transition-colors hover:text-ink">
              {pathways[id].label} <ArrowRight className="size-4" aria-hidden />
            </a>
          ))}
        </nav>
      </PageHero>

      {services.length ? (
        <Container className="pb-section">
          <h2 className="sr-only">All services</h2>
          <ol className="service-index" data-services>
            {services.map((service, i) => (
              <li key={service.slug}>
                <Link href={`/services/${service.slug}`} className="service-row group" data-service={service.slug}>
                  <span className="service-number" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex min-w-0 flex-col gap-3">
                    <span className="type-label text-ink-muted">{service.verb}</span>
                    <span className="service-name">{service.title}</span>
                    <span className="type-body max-w-[52ch] text-ink-secondary">{service.summary}</span>
                  </span>
                  <span className="service-items" aria-label={`Includes`}>
                    {service.deliverables.slice(0, 4).map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                    {service.deliverables.length > 4 ? <span className="text-ink-muted">and {service.deliverables.length - 4} more</span> : null}
                  </span>
                  <ServiceVisual project={projectFor(service.projectSlugs)} verb={service.verb} sizes="(min-width: 1024px) 16rem, 92vw" priority={i === 0} className="service-thumb" />
                  <ArrowUpRight className="service-arrow size-5" aria-hidden />
                </Link>
              </li>
            ))}
          </ol>
        </Container>
      ) : (
        <InPreparation>The services are being prepared and will be published here.</InPreparation>
      )}

      {used.size ? (
        <Section surface="light" aria-labelledby="engagements-title" className="z-1 bg-canvas">
          <Hem id="hem-services-engagements" />
          <Container className="grid gap-10 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-4">
              <h2 id="engagements-title" className="home-title">
                How the work is <span className="type-editorial">arranged</span>
              </h2>
              <p className="type-body-lg text-ink-secondary">
                The same service can be bought, hired or maintained. The arrangement, and any price, is settled in the pathway it belongs to, never on this page.
              </p>
            </div>
            <dl className="engagement-ledger lg:col-span-8" data-engagements>
              {engagementOrder
                .filter((id) => used.has(id))
                .map((id) => (
                  <div key={id}>
                    <dt className="type-h3">{engagements[id].label}</dt>
                    <dd className="type-body text-ink-secondary">{engagements[id].text}</dd>
                    <dd>
                      <Link href={engagements[id].href} className="type-body-sm inline-flex min-h-11 items-center gap-1.5 text-ink transition-colors hover:text-champagne">
                        {engagements[id].via} <ArrowRight className="size-4" aria-hidden />
                      </Link>
                    </dd>
                  </div>
                ))}
            </dl>
          </Container>
        </Section>
      ) : null}

      <Section surface="indigo" aria-labelledby="pathways-title" className="z-1 bg-canvas">
        <Hem id="hem-services-pathways" flip />
        <Container className="flex flex-col gap-[clamp(2rem,1.5rem+2vw,3.5rem)]">
          <h2 id="pathways-title" className="home-title max-w-[18ch]">
            Three ways to <span className="type-editorial">work together</span>
          </h2>
          <div className="pathway-ledger" data-pathways>
            {(["paid", "hire", "collaborate"] as const).map((id, i) => (
              <section key={id} id={id} aria-labelledby={`pathway-${id}`} className="scroll-mt-28">
                <p className="type-label text-ink-muted">{String(i + 1).padStart(2, "0")}</p>
                <h3 id={`pathway-${id}`} className="pathway-name">
                  {pathways[id].label}
                </h3>
                <p className="type-body text-ink-secondary">{pathways[id].text}</p>
                <Link href={pathways[id].href} className="type-body mt-auto inline-flex min-h-11 w-fit items-center gap-2 font-medium transition-colors hover:text-champagne" data-pathway={id}>
                  {pathways[id].action} <ArrowUpRight className="size-4" aria-hidden />
                </Link>
              </section>
            ))}
          </div>
          <p className="type-body border-t border-line pt-6 text-ink-secondary">
            Already have a website or app?{" "}
            <Link href="/improve" className="inline-flex min-h-11 items-center gap-1.5 text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-champagne">
              Improve it instead of starting again
            </Link>
          </p>
        </Container>
      </Section>
    </>
  );
}
