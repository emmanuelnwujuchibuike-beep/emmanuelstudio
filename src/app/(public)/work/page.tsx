import "@/styles/work.css";
import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { primaryCta } from "@/config/navigation";
import { buildPageMetadata, getBrand } from "@/features/branding/server";
import { portfolioCategories } from "@/features/projects/categories";
import { MotionShowcase } from "@/features/projects/components/motion-showcase";
import { ProjectCard } from "@/features/projects/components/project-card";
import { ProjectFilter } from "@/features/projects/components/project-filter";
import { getProjects } from "@/features/projects/queries";

const page = {
  title: "Work",
  description: "Websites, web applications, digital products and commercial motion graphics.",
  path: "/work",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default async function WorkPage() {
  const projects = await getProjects();
  return (
    <>
      <Container className="flex flex-col gap-3 pt-[clamp(1.75rem,1rem+3vw,4rem)] pb-[clamp(1.5rem,1rem+2vw,3rem)] sm:flex-row sm:items-end sm:justify-between">
        <h1 className="work-title">Work</h1>
        <p className="type-body max-w-[34ch] text-ink-secondary sm:pb-2 sm:text-right">
          Films, websites and apps. Demonstrations are marked.
        </p>
      </Container>

      <Section
        spacing="none"
        aria-labelledby="featured-title"
        className="pb-[calc(var(--spacing-section)+clamp(2.5rem,8vw,7.5rem))]"
      >
        <Container>
          <h2 id="featured-title" className="sr-only">
            Featured work
          </h2>
          <ProjectFilter
            param="category"
            label="Kinds of work"
            options={portfolioCategories}
            noun={["project", "projects"]}
            variant="headline"
            listClassName="work-grid"
            items={projects.map((project, i) => ({
              id: project.id,
              tags: [project.category],
              node: (
                <ProjectCard
                  project={project}
                  scope="work"
                  lead={i === 0}
                  eager={i === 0}
                  showFacts
                  sizes={i === 0 ? "92vw" : "(min-width: 1024px) 70vw, 92vw"}
                />
              ),
            }))}
            empty={
              <p className="type-body-lg max-w-[36ch] text-ink-secondary">Nothing published in this category yet.</p>
            }
          />
        </Container>
      </Section>

      <MotionShowcase projects={projects} />

      <Section aria-labelledby="work-next">
        <Container className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="work-next" className="home-title home-statement max-w-[14ch]">
            Yours could <span className="type-editorial">be next.</span>
          </h2>
          <ButtonLink
            href={primaryCta.href}
            size="lg"
            className="self-start lg:self-auto"
            iconRight={<ArrowUpRight className="size-4" aria-hidden />}
          >
            {primaryCta.label}
          </ButtonLink>
        </Container>
      </Section>
    </>
  );
}
