import "@/styles/work.css";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { StaticImage } from "@/components/ui/static-image";
import { primaryCta } from "@/config/navigation";
import { buildPageMetadata, getBrand } from "@/features/branding/server";
import { classificationLabels, MOTION, motionCategories } from "@/features/projects/categories";
import { FilmWithStills, splitStills } from "@/features/projects/components/film-with-stills";
import { ProjectArt } from "@/features/projects/components/project-art";
import { ProjectCard } from "@/features/projects/components/project-card";
import { VideoPlayer } from "@/features/projects/components/video-player";
import { getProject, getProjects, getRelatedProjects } from "@/features/projects/queries";
import type { Project } from "@/features/projects/types";
import { cn } from "@/lib/utils";

type Props = PageProps<"/work/[slug]">;

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return { title: "Project not found" };
  return {
    ...buildPageMetadata(await getBrand(), {
      title: project.title,
      description: project.description,
      path: `/work/${project.slug}`,
    }),
    // A demonstration has no story worth finding in a search.
    ...(project.classification === "demonstration" ? { robots: { index: false } } : {}),
  };
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  if (!project) notFound();

  const { story } = project;
  const related = await getRelatedProjects(project);
  const isFilm = project.category === MOTION;
  const chapters: [string, string | null | undefined][] = [
    ["Overview", story?.overview],
    ["Purpose", story?.purpose],
    ["My contribution", story?.contribution],
    ["Creative direction", story?.direction],
  ];

  return (
    <>
      <Container className="flex flex-col gap-8 pt-[clamp(1.5rem,1rem+2vw,3rem)] pb-[clamp(2rem,1.5rem+3vw,4rem)]">
        <Link
          href="/work"
          className="type-body-sm inline-flex min-h-11 w-fit items-center gap-2 text-ink-secondary transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> All work
        </Link>
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-12 lg:items-end">
          <h1 className="home-title home-statement lg:col-span-8">{project.title}</h1>
          <div className="flex flex-col gap-3 lg:col-span-4">
            <p
              className={cn(
                "type-body",
                project.classification === "demonstration" ? "text-champagne" : "text-ink-secondary",
              )}
            >
              {project.kind}, {classificationLabels[project.classification].toLowerCase()}
            </p>
            <p className="type-body-lg text-ink-secondary">{project.description}</p>
          </div>
        </div>
      </Container>

      <Container>
        <Showcase project={project} />
        <Facts project={project} />
      </Container>

      <Container className="pb-section">
        {story ? (
          <div className="flex flex-col">
            {chapters.map(([title, text]) =>
              text ? (
                <Chapter key={title} title={title}>
                  <p className="type-body-lg max-w-[52ch]">{text}</p>
                </Chapter>
              ) : null,
            )}
            {story.process.length ? (
              <Chapter title="Process">
                <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
                  {story.process.map((step) => (
                    <div key={step.title} className="flex flex-col gap-1.5">
                      <dt className="type-h3">{step.title}</dt>
                      <dd className="type-body text-ink-secondary">{step.text}</dd>
                    </div>
                  ))}
                </dl>
              </Chapter>
            ) : null}
            {story.result ? (
              <Chapter title="Final result">
                <p className="type-body-lg max-w-[52ch]">{story.result}</p>
              </Chapter>
            ) : null}
          </div>
        ) : (
          <p className="type-body-lg max-w-[52ch] border-t border-line pt-10 text-ink-secondary">
            {project.classification === "demonstration"
              ? "This is a demonstration of layout and interface, not work for a client, so there is no case study to tell."
              : "The story behind this project hasn’t been written up yet."}
          </p>
        )}
        <Gallery project={project} />
      </Container>

      <Section surface="light" aria-labelledby="project-next">
        <Container className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="project-next" className="home-title home-statement max-w-[14ch]">
            {isFilm ? "Got something" : "Got one"}{" "}
            <span className="type-editorial">{isFilm ? "to show?" : "to build?"}</span>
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

      {related.length ? (
        <Section aria-labelledby="related-title">
          <Container className="flex flex-col gap-[clamp(2rem,1.5rem+2vw,3.5rem)]">
            <h2 id="related-title" className="home-title">
              More <span className="type-editorial">work</span>
            </h2>
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2">
              {related.map((item) => (
                <ProjectCard
                  key={item.id}
                  project={item}
                  scope={`${project.slug}-more`}
                  sizes="(min-width: 768px) 45vw, 92vw"
                  frameClassName="aspect-[4/3]"
                />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}
    </>
  );
}

/** The main picture: the film when there is one, otherwise the cover. */
function Showcase({ project }: { project: Project }) {
  const film = project.videos[0];
  if (film) {
    const tall = film.height > film.width;
    return (
      <div className={tall ? "mx-auto max-w-md" : undefined}>
        <FilmWithStills stills={splitStills(project).beside} title={project.title}>
          <VideoPlayer title={project.title} video={film}>
            <StaticImage
              src={film.poster.src}
              alt={film.poster.alt}
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1440px) 1344px, 94vw"
              className="object-cover"
            />
          </VideoPlayer>
        </FilmWithStills>
        {film.description ? (
          <p className="type-body-sm max-w-[80ch] pt-4 text-ink-muted">{film.description}</p>
        ) : null}
      </div>
    );
  }
  const { cover } = project;
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-surface lg:aspect-[16/9]">
      {cover.type === "image" ? (
        <StaticImage
          src={cover.image.src}
          alt={cover.image.alt}
          fill
          loading="eager"
          fetchPriority="high"
          sizes="94vw"
          className="object-cover"
        />
      ) : (
        <ProjectArt kind={cover.art} scope={project.slug} />
      )}
    </div>
  );
}

function Facts({ project }: { project: Project }) {
  const film = project.videos[0];
  const kinds = motionCategories.filter((c) => project.motionCategories.includes(c.id)).map((c) => c.label);
  const facts: [string, ReactNode][] = [
    ["Category", kinds.join(", ")],
    ["Year", project.year],
    ["Length", film?.seconds ? `${film.seconds} seconds` : null],
    ["Made with", project.tools.join(", ")],
  ];
  const known = facts.filter(([, value]) => value);
  if (!known.length) return <div className="h-12" />;
  return (
    <dl className="grid gap-x-8 gap-y-6 py-[clamp(2.5rem,2rem+3vw,5rem)] sm:grid-cols-2 lg:grid-cols-4">
      {known.map(([name, value]) => (
        <div key={name} className="flex flex-col gap-1.5">
          <dt className="type-body-sm text-ink-muted">{name}</dt>
          <dd className="type-body text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Chapter({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-4 border-t border-line py-8 lg:grid-cols-12 lg:py-10">
      <h2 className="font-heading text-[clamp(1.5rem,1.2rem+1vw,2.25rem)] leading-tight font-light tracking-[-0.02em] lg:col-span-4">
        {title}
      </h2>
      <div className="lg:col-span-8">{children}</div>
    </div>
  );
}

/** Stills beside any other cuts of the film. */
function Gallery({ project }: { project: Project }) {
  const cuts = project.videos.slice(1);
  const stills = splitStills(project).rest;
  if (!cuts.length && !stills.length) return null;
  return (
    <div className="grid gap-4 pt-10 sm:gap-6 lg:grid-cols-12">
      {stills.length ? (
        <div
          className={cn(
            "grid content-start gap-4 sm:gap-6",
            cuts.length ? "lg:col-span-7" : cn("lg:col-span-12", stills.length > 1 && "lg:grid-cols-2"),
          )}
        >
          {stills.map((still, i) => (
            <StaticImage
              key={i}
              src={still.src}
              alt={still.alt}
              {...(typeof still.src === "string" ? { width: 1600, height: 900 } : {})}
              sizes="(min-width: 1024px) 55vw, 92vw"
              className="h-auto w-full rounded-sm"
            />
          ))}
        </div>
      ) : null}
      {cuts.map((cut) => (
        <figure key={cut.id} className="mx-auto flex w-full max-w-md flex-col gap-3 lg:col-span-5 lg:max-w-none">
          <VideoPlayer title={`${project.title}, ${cut.label.toLowerCase()} cut`} video={cut}>
            <StaticImage
              src={cut.poster.src}
              alt={cut.poster.alt}
              fill
              sizes="(min-width: 1024px) 38vw, 92vw"
              className="object-cover"
            />
          </VideoPlayer>
          <figcaption className="type-body-sm text-ink-muted">{cut.label} cut</figcaption>
        </figure>
      ))}
    </div>
  );
}
