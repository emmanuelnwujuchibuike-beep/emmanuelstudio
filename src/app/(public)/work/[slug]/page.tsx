import "@/styles/work.css";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { getImageProps } from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Chapter } from "@/components/layout/chapter";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { ButtonLink } from "@/components/ui";
import { StaticImage } from "@/components/ui/static-image";
import { buildPageMetadata, getBrand, getCanonicalBase } from "@/features/branding/server";

import { deliverySpecs, isSubstantive, nextStep } from "@/features/projects/case-study";
import { classificationLabels, MOTION, motionCategories, portfolioCategories } from "@/features/projects/categories";
import { DeviceScreens } from "@/features/projects/components/device-screens";
import { FilmWithStills, splitStills } from "@/features/projects/components/film-with-stills";
import { LivePreview } from "@/features/projects/components/live-preview";
import { ProjectArt } from "@/features/projects/components/project-art";
import { ProjectCard } from "@/features/projects/components/project-card";
import { StillsViewer } from "@/features/projects/components/stills-viewer";
import { VideoPlayer } from "@/features/projects/components/video-player";
import { getPreview } from "@/features/projects/preview-check";
import { getAdjacentProjects, getProject, getProjects, getRelatedProjects } from "@/features/projects/queries";
import type { Project } from "@/features/projects/types";
import { cn } from "@/lib/utils";

type Props = PageProps<"/work/[slug]">;

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

function coverOf(project: Project) {
  const image = project.cover.type === "image" ? project.cover.image : project.videos[0]?.poster;
  if (!image || typeof image.src === "string") return null;
  return { url: image.src.src, width: image.src.width, height: image.src.height, alt: image.alt };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return { title: "Project not found" };
  const cover = coverOf(project);
  return {
    ...buildPageMetadata(await getBrand(), {
      title: project.seo?.title ?? project.title,
      description: project.seo?.description ?? project.description,
      path: `/work/${project.slug}`,
      image: cover?.url ?? null,
      imageSize: cover ? { width: cover.width, height: cover.height } : undefined,
    }),
    // Indexed when there is a real story to read; thin pages stay out of search.
    ...(isSubstantive(project) ? {} : { robots: { index: false } }),
  };
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  if (!project) notFound();

  const brand = await getBrand();
  const origin = getCanonicalBase(brand).origin;
  const [related, adjacent, preview] = await Promise.all([
    getRelatedProjects(project),
    getAdjacentProjects(project),
    getPreview(project.preview, origin),
  ]);
  const { story, film } = project;
  const isFilm = project.category === MOTION;
  const step = nextStep(project);
  const category = portfolioCategories.find((c) => c.id === project.category)?.label;
  const chapters: [string, string | null | undefined][] = [
    ["Overview", story?.overview],
    ["The objective", story?.purpose],
    ["Creative direction", story?.direction],
    ["My contribution", story?.contribution],
  ];
  const specs = isFilm ? deliverySpecs(project.videos) : [];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(project, origin, brand.brandName) }} />

      <Container className="flex flex-col gap-8 pt-[clamp(1.5rem,1rem+2vw,3rem)] pb-[clamp(2rem,1.5rem+3vw,4rem)]">
        <Link
          href="/work"
          className="type-body-sm inline-flex min-h-11 w-fit items-center gap-2 text-ink-secondary transition-colors hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden /> All work
        </Link>
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-12 lg:items-end">
          <div className="flex flex-col gap-4 lg:col-span-8">
            {category ? <p className="type-label text-ink-muted">{category}</p> : null}
            <h1 className="home-title home-statement">{project.title}</h1>
          </div>
          <div className="flex flex-col gap-3 lg:col-span-4">
            <p
              data-classification={project.classification}
              className={cn("type-body", project.classification === "demonstration" ? "text-champagne" : "text-ink-secondary")}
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
              <Chapter title={isFilm ? "How it was made" : "Design and development"}>
                <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-3">
                  {story.process.map((s) => (
                    <div key={s.title} className="flex flex-col gap-1.5">
                      <dt className="type-h3">{s.title}</dt>
                      <dd className="type-body text-ink-secondary">{s.text}</dd>
                    </div>
                  ))}
                </dl>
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

        {film ? <FilmChapters project={project} /> : null}

        {project.features?.length ? (
          <Chapter title="What it does">
            <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {project.features.map((f) => (
                <div key={f.title} className="flex flex-col gap-1.5">
                  <dt className="type-h3">{f.title}</dt>
                  <dd className="type-body text-ink-secondary">{f.text}</dd>
                </div>
              ))}
            </dl>
          </Chapter>
        ) : null}

        {project.tools.length ? (
          <Chapter title="Tools and technologies">
            <ul className="flex flex-wrap gap-2" aria-label="Tools and technologies">
              {project.tools.map((tool) => (
                <li key={tool} className="type-body-sm rounded-full border border-line-strong px-4 py-2">
                  {tool}
                </li>
              ))}
            </ul>
          </Chapter>
        ) : null}

        {specs.length ? (
          <Chapter title="Delivery">
            <dl className="flex flex-col" data-delivery>
              {specs.map((s) => (
                <div key={s.label} className="grid gap-1 border-t border-line py-3 first:border-t-0 first:pt-0 sm:grid-cols-[10rem_1fr]">
                  <dt className="type-body-sm text-ink-muted">{s.label}</dt>
                  <dd className="type-body">{s.value}</dd>
                </div>
              ))}
            </dl>
          </Chapter>
        ) : null}

        {preview ? (
          <Chapter title="The live site" id="live-site">
            <LivePreview preview={preview} screens={project.screens ?? []} />
          </Chapter>
        ) : project.screens?.length ? (
          <Chapter title="Screens">
            <DeviceScreens screens={project.screens} />
          </Chapter>
        ) : null}

        <Gallery project={project} />

        {story?.result ? (
          <Chapter title="Final presentation">
            <p className="type-body-lg max-w-[52ch]">{story.result}</p>
          </Chapter>
        ) : null}
      </Container>

      {adjacent.previous && adjacent.next ? (
        <nav aria-label="More projects" className="border-t border-line">
          <Container className="grid sm:grid-cols-2">
            <Link href={`/work/${adjacent.previous.slug}`} rel="prev" className="project-step group flex min-h-24 flex-col justify-center gap-1 py-6 sm:pr-8">
              <span className="type-body-sm inline-flex items-center gap-2 text-ink-muted">
                <ArrowLeft className="size-4" aria-hidden /> Previous project
              </span>
              <span className="type-h3 transition-colors group-hover:text-champagne">{adjacent.previous.title}</span>
            </Link>
            <Link
              href={`/work/${adjacent.next.slug}`}
              rel="next"
              className="project-step group flex min-h-24 flex-col justify-center gap-1 border-t border-line py-6 sm:items-end sm:border-t-0 sm:border-l sm:pl-8 sm:text-right"
            >
              <span className="type-body-sm inline-flex items-center gap-2 text-ink-muted">
                Next project <ArrowRight className="size-4" aria-hidden />
              </span>
              <span className="type-h3 transition-colors group-hover:text-champagne">{adjacent.next.title}</span>
            </Link>
          </Container>
        </nav>
      ) : null}

      <Section surface="light" aria-labelledby="project-next">
        <Container className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="project-next" className="home-title home-statement max-w-[14ch]">
            {step.heading[0]} <span className="type-editorial">{step.heading[1]}</span>
          </h2>
          <div className="flex flex-wrap gap-3 self-start lg:self-auto">
            <ButtonLink href={step.href} size="lg" iconRight={<ArrowUpRight className="size-4" aria-hidden />}>
              {step.label}
            </ButtonLink>
            {step.href !== "/start-a-project" ? (
              <ButtonLink href="/start-a-project" size="lg" variant="secondary">
                Start a project
              </ButtonLink>
            ) : null}
          </div>
        </Container>
      </Section>

      {related.length ? (
        <Section aria-labelledby="related-title">
          <Container className="flex flex-col gap-[clamp(2rem,1.5rem+2vw,3.5rem)]">
            <h2 id="related-title" className="home-title">
              {isFilm ? (
                <>
                  More <span className="type-editorial">films</span>
                </>
              ) : (
                <>
                  More <span className="type-editorial">work</span>
                </>
              )}
            </h2>
            <div className="grid gap-x-8 gap-y-14 md:grid-cols-2" data-related>
              {related.map((item) => (
                <ProjectCard key={item.id} project={item} scope={`${project.slug}-more`} sizes="(min-width: 768px) 45vw, 92vw" frameClassName="aspect-[4/3]" />
              ))}
            </div>
          </Container>
        </Section>
      ) : null}
    </>
  );
}

/** How the film was made: concept, the script as it reads on screen, technique, type and sound. */
function FilmChapters({ project }: { project: Project }) {
  const film = project.film!;
  return (
    <>
      {film.concept ? (
        <Chapter title="The concept">
          <p className="type-body-lg max-w-[52ch]">{film.concept}</p>
        </Chapter>
      ) : null}
      {film.script.length ? (
        <Chapter title="The script">
          <blockquote className="film-script flex flex-col gap-2" data-script>
            {film.script.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </blockquote>
          <p className="type-body-sm pt-4 text-ink-muted">Lines as they appear on screen.</p>
        </Chapter>
      ) : null}
      {film.techniques ? (
        <Chapter title="3D and animation">
          <p className="type-body-lg max-w-[52ch]">{film.techniques}</p>
        </Chapter>
      ) : null}
      {film.typography ? (
        <Chapter title="Typography and motion">
          <p className="type-body-lg max-w-[52ch]">{film.typography}</p>
        </Chapter>
      ) : null}
      {film.sound ? (
        <Chapter title="Sound design">
          <p className="type-body-lg max-w-[52ch]">{film.sound}</p>
        </Chapter>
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
        {film.description ? <p className="type-body-sm max-w-[80ch] pt-4 text-ink-muted">{film.description}</p> : null}
      </div>
    );
  }
  const { cover } = project;
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-surface lg:aspect-[16/9]">
      {cover.type === "image" ? (
        <StaticImage src={cover.image.src} alt={cover.image.alt} fill loading="eager" fetchPriority="high" sizes="94vw" className="object-cover" />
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
    ["Type", kinds.length ? kinds.join(", ") : project.kind],
    ["Year", project.year],
    ["Status", classificationLabels[project.classification]],
    ["Length", film?.seconds ? `${film.seconds} seconds` : null],
  ];
  const known = facts.filter(([, value]) => value);
  return (
    <dl className="grid gap-x-8 gap-y-6 py-[clamp(2.5rem,2rem+3vw,5rem)] sm:grid-cols-2 lg:grid-cols-4" data-facts>
      {known.map(([name, value]) => (
        <div key={name} className="flex flex-col gap-1.5">
          <dt className="type-body-sm text-ink-muted">{name}</dt>
          <dd className="type-body text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The rest of the pictures (each opens large) and any other cuts of the film. */
function Gallery({ project }: { project: Project }) {
  const cuts = project.videos.slice(1);
  const stills = splitStills(project).rest;
  if (!cuts.length && !stills.length) return null;
  return (
    <Chapter title={cuts.length ? "Gallery and other cuts" : "Gallery"}>
      <div className="flex flex-col gap-10">
        {cuts.map((cut) => (
          <figure key={cut.id} className={cn("flex w-full flex-col gap-3", cut.height > cut.width && "max-w-sm")}>
            <VideoPlayer title={`${project.title}, ${cut.label.toLowerCase()} cut`} video={cut}>
              <StaticImage src={cut.poster.src} alt={cut.poster.alt} fill sizes="(min-width: 1024px) 38vw, 92vw" className="object-cover" />
            </VideoPlayer>
            <figcaption className="type-body-sm text-ink-muted">
              {cut.label} cut{cut.description ? `: ${cut.description}` : ""}
            </figcaption>
          </figure>
        ))}
        {stills.length ? (
          <StillsViewer
            layout="grid"
            title={project.title}
            stills={stills.map((still) => ({
              alt: still.alt,
              thumb: getImageProps({ src: still.src, alt: still.alt, fill: true, sizes: "(min-width: 768px) 60vw, 92vw", className: "object-cover" }).props,
              full: getImageProps({ src: still.src, alt: still.alt, width: 1600, height: 900, sizes: "96vw", loading: "eager" }).props,
            }))}
          />
        ) : null}
      </div>
    </Chapter>
  );
}

/** Structured data: a creative work by the studio, with its film where there is one. Facts only. */
function jsonLd(project: Project, origin: string, brandName: string): string {
  const url = `${origin}/work/${project.slug}`;
  const cover = coverOf(project);
  const film = project.videos[0];
  const data = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.description,
    url,
    ...(project.year ? { dateCreated: String(project.year) } : {}),
    creator: { "@type": "Person", name: brandName },
    ...(cover ? { image: new URL(cover.url, origin).href } : {}),
    genre: project.kind,
    ...(project.classification === "demonstration" ? { creativeWorkStatus: "Demonstration" } : {}),
    ...(film
      ? {
          video: {
            "@type": "VideoObject",
            name: project.title,
            description: film.description ?? project.description,
            ...(cover ? { thumbnailUrl: new URL(cover.url, origin).href } : {}),
            contentUrl: new URL(film.sources.at(-1)!.src, origin).href,
            ...(film.seconds ? { duration: `PT${film.seconds}S` } : {}),
            width: film.width,
            height: film.height,
          },
        }
      : {}),
  };
  // "<" escaped so the JSON can never close the script tag.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
