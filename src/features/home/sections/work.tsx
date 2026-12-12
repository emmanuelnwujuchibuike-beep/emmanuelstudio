import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { portfolioCategories } from "@/features/projects/categories";
import { ProjectCard } from "@/features/projects/components/project-card";
import { ProjectFilter } from "@/features/projects/components/project-filter";
import { getProjects } from "@/features/projects/queries";
import { Hem } from "../visuals/hem";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** Most projects the homepage lists; the rest are on the work page. */
const LIMIT = 9;

/**
 * The work, straight after the hero: films, websites, applications and
 * products in one list. Pick a kind to narrow it. Films play a silent loop
 * as they pass the middle of the screen, or under the mouse, and every card
 * opens its project.
 */
export async function Work({ settings }: HomeSectionProps) {
  const projects = (await getProjects()).slice(0, LIMIT);
  const note =
    settings.description ??
    "Commercial films, websites, applications and digital products. Pick a kind, and scroll past a film to see it move. Pieces made to show an idea are marked as demonstrations.";

  return (
    <Section id="work" aria-labelledby="work-title" className="z-1 bg-canvas">
      {/* The curved hem laid over the hero, as the section under the hero always has. */}
      <Hem id="hem-work" />
      <Container className="flex flex-col gap-y-[clamp(2rem,1.5rem+2.5vw,4rem)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading id="work-title" heading={settings.heading} className="home-display rise" />
          <p className="type-body max-w-[44ch] text-ink-secondary lg:pb-3">{note}</p>
        </div>

        {projects.length ? (
          <ProjectFilter
            param="work"
            label="Kinds of work"
            options={portfolioCategories}
            noun={["project", "projects"]}
            variant="chips"
            listClassName="home-work-grid"
            items={projects.map((project, i) => ({
              id: project.id,
              tags: [project.category],
              node: (
                <ProjectCard
                  project={project}
                  scope="home"
                  lead={i === 0}
                  sizes={i === 0 ? "(min-width: 1024px) 62vw, (min-width: 640px) 92vw, 92vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 92vw"}
                />
              ),
            }))}
            empty={<p className="type-body-lg max-w-[36ch] text-ink-secondary">Nothing published in this category yet.</p>}
          />
        ) : (
          <p className="type-body-lg border-t border-line py-10 text-ink-secondary">
            The first case studies are being prepared.
          </p>
        )}

        {settings.cta ? (
          <ButtonLink
            href={settings.cta.href}
            size="lg"
            variant="secondary"
            className="self-start"
            iconRight={<ArrowUpRight className="size-4" aria-hidden />}
          >
            {settings.cta.label}
          </ButtonLink>
        ) : null}
      </Container>
    </Section>
  );
}
