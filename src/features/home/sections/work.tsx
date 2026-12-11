import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { ProjectCard } from "@/features/projects/components/project-card";
import { getFeaturedProjects } from "@/features/projects/queries";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** Placement of each featured project on the 12-column editorial grid. */
const slots = [
  {
    tile: "lg:col-span-12 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-8",
    frame: "aspect-[4/3] lg:col-span-9 lg:-ml-(--spacing-gutter) lg:aspect-[16/10]",
    text: "lg:col-span-3",
  },
  { tile: "sm:mr-[12%] lg:col-span-5 lg:mr-0", frame: "aspect-[4/5]", text: "" },
  { tile: "lg:col-span-6 lg:col-start-7 lg:mt-48", frame: "aspect-[4/3]", text: "" },
];

/** Featured projects as a magazine spread: one lead, two offset. */
export async function Work({ settings }: HomeSectionProps) {
  const projects = (await getFeaturedProjects()).slice(0, slots.length);
  const note =
    settings.description ??
    (projects.some((project) => project.classification === "demonstration")
      ? "Case studies are on their way. These three are demonstrations, made to show how each project will be presented."
      : null);

  return (
    <Section id="work" aria-labelledby="work-title" className="bg-canvas">
      <Container className="flex flex-col gap-y-[clamp(2.5rem,2rem+3vw,5rem)]">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading id="work-title" heading={settings.heading} className="home-display rise" />
          {note ? <p className="type-body max-w-[40ch] text-ink-secondary lg:pb-3">{note}</p> : null}
        </div>

        {projects.length ? (
          <div className="grid gap-x-8 gap-y-16 lg:grid-cols-12 lg:gap-y-24">
            {projects.map((project, i) => (
              <ProjectCard
                key={project.id}
                project={project}
                scope="home"
                lead={i === 0}
                className={slots[i]!.tile}
                frameClassName={slots[i]!.frame}
                textClassName={slots[i]!.text}
                sizes={i === 0 ? "(min-width: 1024px) 75vw, 92vw" : "(min-width: 1024px) 45vw, 92vw"}
              />
            ))}
          </div>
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
