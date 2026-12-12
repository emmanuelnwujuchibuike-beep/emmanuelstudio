import "@/styles/services.css";
import "@/styles/hire.css";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Chapter } from "@/components/layout/chapter";
import { Container } from "@/components/layout/container";
import { PageHero } from "@/components/layout/page-hero";
import { Section } from "@/components/layout/section";
import { getBrandContactEmail } from "@/features/branding";
import { buildPageMetadata, getBrand, getCanonicalBase } from "@/features/branding/server";
import { engagementTypeOrder, workTypeOrder, workTypes } from "@/features/hiring/budget";
import { PackageEntry } from "@/features/hiring/components/package-entry";
import { RequestPlanner } from "@/features/hiring/components/request-planner";
import { getHireCatalogue } from "@/features/hiring/queries";
import type { HireEngagementTypeId } from "@/features/hiring/types";
import { Cadence } from "@/features/home/visuals/cadence";
import { Hem } from "@/features/home/visuals/hem";
import { getCategories } from "@/features/products/queries";
import { ProjectCard } from "@/features/projects/components/project-card";
import { getProjects } from "@/features/projects/queries";

const page = {
  title: "Hire me",
  description: "Hire Emmanuel Chris as your developer for a set period: by the hour, week or month, for a fixed duration, or on terms shaped around you.",
  path: "/hire",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

const cadence: Record<HireEngagementTypeId, "hour" | "week" | "month" | "project" | "custom"> = {
  hourly: "hour",
  weekly: "week",
  monthly: "month",
  "fixed-duration": "project",
  custom: "custom",
};

const steps = [
  { title: "You send a request", text: "Choose a package or describe what you need, with a period and a budget if you have one. It costs nothing." },
  { title: "I read it and reply", text: "With questions, or a short proposal: what I would take on, for how long, and what it would cost." },
  { title: "We agree it in writing", text: "Scope, period, working time, price and payment terms. Nothing is binding before this." },
  { title: "The work begins", text: "On the agreed date, with regular updates you can see and test." },
];

export default async function HirePage() {
  const [{ types, packages }, projects, categories, brand] = await Promise.all([getHireCatalogue(), getProjects(), getCategories(), getBrand()]);
  const origin = getCanonicalBase(brand).origin;
  const email = getBrandContactEmail(brand);

  const typesInOrder = engagementTypeOrder.flatMap((id) => types.filter((t) => t.id === id));
  const shown = [...new Set(packages.flatMap((p) => p.projectSlugs))].flatMap((slug) => projects.filter((p) => p.slug === slug)).slice(0, 3);
  const currencies = [...new Set([...packages.flatMap((p) => (p.budget.currency ? [p.budget.currency] : [])), brand.regional.currency])];
  const usedCategories = categories.filter((c) => c.slug !== "bundles");

  return (
    <>
      {packages.length ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ItemList",
              name: "Ways to hire Emmanuel Chris",
              itemListElement: packages.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: `${origin}/hire#pkg-${p.slug}` })),
            }).replace(/</g, "\\u003c"),
          }}
        />
      ) : null}

      <PageHero
        art="hire"
        eyebrow="Hire me"
        title={
          <>
            Your developer, <span className="type-editorial">for as long as you need</span>
          </>
        }
        lead="Hire me to work with your company for an agreed period: to build a new product, upgrade the one you have, keep it running or advise your team. You’re not buying a product here. You’re reserving my time, on terms we agree together."
      >
        <nav aria-label="On this page" className="flex flex-wrap gap-x-6 gap-y-2">
          {[
            ["#arrangements", "How it’s arranged"],
            ["#packages", "Packages and budgets"],
            ["#request", "Send a request"],
          ].map(([href, text]) => (
            <a key={href} href={href} className="type-body inline-flex min-h-11 items-center gap-2 text-ink-secondary transition-colors hover:text-ink">
              {text} <ArrowRight className="size-4" aria-hidden />
            </a>
          ))}
        </nav>
      </PageHero>

      <Container className="pb-section">
        <Chapter title="What hiring me means" id="meaning">
          <div className="hire-prose" data-hire-meaning>
            <p>
              I work as an external developer for your company or for you: on your product, in your tools, for the period we agree. You get the same person from the first plan to the last
              release, and the code is yours.
            </p>
            <p>
              It suits startups building a first version, companies whose website or SaaS needs to move faster, and teams that need a developer for a few months, a few days a week, or a
              few hours of advice.
            </p>
            <p className="text-ink-muted">
              Want a fixed deliverable at a set price instead?{" "}
              <Link href="/products" className="text-ink underline decoration-line-strong underline-offset-4 hover:text-champagne">
                Buy a defined project
              </Link>
              . Proposing a partnership?{" "}
              <Link href="/collaborate" className="text-ink underline decoration-line-strong underline-offset-4 hover:text-champagne">
                That’s a collaboration
              </Link>
              , which has no package or rate.
            </p>
          </div>
        </Chapter>

        <Chapter title="The kinds of work" id="work-types">
          <dl className="hire-work-types" data-work-types>
            {workTypeOrder.map((w) => (
              <div key={w}>
                <dt className="type-h3">{workTypes[w].label}</dt>
                <dd className="type-body text-ink-secondary">{workTypes[w].text}</dd>
              </div>
            ))}
          </dl>
        </Chapter>
      </Container>

      {typesInOrder.length ? (
        <Section surface="light" aria-labelledby="arrangements-title" className="z-1 bg-canvas" id="arrangements">
          <Hem id="hem-hire-arrangements" />
          <Container className="grid gap-10 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-4">
              <h2 id="arrangements-title" className="home-title">
                How it can be <span className="type-editorial">arranged</span>
              </h2>
              <p className="type-body-lg text-ink-secondary">
                Pick the rhythm that fits the work. Each package says its shortest and longest period; within those, the length is yours to choose, and it can be extended by agreement.
              </p>
            </div>
            <ul className="hire-arrangements lg:col-span-8" data-arrangements>
              {typesInOrder.map((t) => (
                <li key={t.id} data-arrangement={t.id}>
                  <h3 className="type-h3">{t.label}</h3>
                  <p className="type-body text-ink-secondary">{t.description}</p>
                  <Cadence kind={cadence[t.id]} />
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      <Container className="py-section" id="packages">
        <div className="mb-[clamp(2rem,1.5rem+2vw,3.5rem)] grid gap-8 lg:grid-cols-12 lg:items-end">
          <h2 className="home-title lg:col-span-7">
            Packages and <span className="type-editorial">budgets</span>
          </h2>
          <div className="hire-budget-note lg:col-span-5" data-budget-rules>
            <p className="type-body text-ink-secondary">
              A budget shown here is what the work usually needs, in the currency stated and for the period stated. It’s a guide, not a contract: the final price is agreed in writing
              after I’ve read your request.
            </p>
            <p className="type-body-sm text-ink-muted">Where no figure is shown, the budget is agreed together. Prices are never converted between currencies.</p>
          </div>
        </div>
        {packages.length ? (
          <ol className="hire-packages" data-hire-packages>
            {packages.map((pkg, i) => (
              <li key={pkg.id}>
                <PackageEntry pkg={pkg} index={i} onPage />
              </li>
            ))}
          </ol>
        ) : (
          <p className="type-body-lg border-t border-line pt-8 text-ink-secondary" data-empty-state="hire-packages">
            Packages aren’t published yet. Describe what you need below and I’ll reply with a proposal.
          </p>
        )}
      </Container>

      {shown.length ? (
        <Container className="pb-section">
          <Chapter title="Work that shows it" id="work">
            <p className="type-body mb-6 max-w-[60ch] text-ink-secondary">Projects built the way a hired engagement runs. Demonstration projects are marked as such on their pages.</p>
            <div className="grid gap-6 md:grid-cols-3" data-hire-projects>
              {shown.map((project) => (
                <ProjectCard key={project.id} project={project} scope="hire" sizes="(min-width: 768px) 30vw, 92vw" frameClassName="aspect-[4/3]" />
              ))}
            </div>
          </Chapter>
        </Container>
      ) : null}

      <Section surface="indigo" aria-labelledby="request-title" className="z-1 bg-canvas" id="request">
        <Hem id="hem-hire-request" flip />
        <Container className="flex flex-col gap-[clamp(2rem,1.5rem+2vw,3.5rem)]">
          <div className="grid gap-8 lg:grid-cols-12">
            <h2 id="request-title" className="home-title lg:col-span-6">
              Send a <span className="type-editorial">request</span>
            </h2>
            <ol className="hire-steps lg:col-span-6" data-hire-steps>
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span className="hire-step-number" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex flex-col gap-1">
                    <span className="type-body font-medium text-ink">{s.title}</span>
                    <span className="type-body-sm text-ink-secondary">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <RequestPlanner
            email={email}
            types={typesInOrder}
            packages={packages.map((p) => ({ slug: p.slug, title: p.title, workType: p.workType, engagement: p.engagement.id, categories: p.categorySlugs, currency: p.budget.currency }))}
            categories={usedCategories.map((c) => ({ slug: c.slug, name: c.name }))}
            currencies={currencies}
          />
          <p className="type-body border-t border-line pt-6 text-ink-secondary">
            Not hiring for a period?{" "}
            <Link href="/products" className="inline-flex min-h-11 items-center gap-1.5 text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-champagne" data-pathway="paid">
              Buy a defined project <ArrowUpRight className="size-4" aria-hidden />
            </Link>{" "}
            or{" "}
            <Link href="/collaborate" className="inline-flex min-h-11 items-center gap-1.5 text-ink underline decoration-line-strong underline-offset-4 transition-colors hover:text-champagne" data-pathway="collaborate">
              propose a collaboration <ArrowUpRight className="size-4" aria-hidden />
            </Link>
          </p>
        </Container>
      </Section>
    </>
  );
}
