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
      <Container className="grid gap-x-8 gap-y-8 pt-[clamp(2.5rem,1rem+5vw,6rem)] pb-[clamp(3.5rem,2rem+5vw,7rem)] lg:grid-cols-12 lg:items-end">
        <h1 className="work-title lg:col-span-8">
          The work, <span className="type-editorial">so&nbsp;far.</span>
        </h1>
        <p className="type-body-lg max-w-[40ch] text-ink-secondary lg:col-span-4 lg:pb-3">
          Websites, web applications, digital products and commercial films. Pieces made to show
          an idea are marked as demonstrations.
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
