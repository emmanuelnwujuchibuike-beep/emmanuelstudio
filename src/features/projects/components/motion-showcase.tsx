import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { TextLink } from "@/components/ui";
import { StaticImage } from "@/components/ui/static-image";
import { Hem } from "@/features/home/visuals/hem";
import { classificationLabels, MOTION, motionCategories } from "../categories";
import type { Project } from "../types";
import { FilmWithStills, splitStills } from "./film-with-stills";
import { ProjectFilter } from "./project-filter";
import { VideoPlayer } from "./video-player";

/** The screening room: commercial films, on their own, ready to play. */
export function MotionShowcase({ projects }: { projects: Project[] }) {
  const films = projects.filter((p) => p.category === MOTION && p.videos.length);
  return (
    <Section id="motion-graphics" surface="light" aria-labelledby="motion-title" className="z-1 scroll-mt-12">
      <Hem id="hem-motion" />
      <Container className="flex flex-col gap-[clamp(2.5rem,2rem+3vw,5rem)]">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end">
          <h2 id="motion-title" className="home-title home-statement lg:col-span-8">
            Commercial <span className="type-editorial">motion graphics</span>
          </h2>
          <p className="type-body-lg text-ink-secondary lg:col-span-4">
            Films made to sell a product, launch it or explain it. Scroll to one and it plays.
          </p>
        </div>
        <ProjectFilter
          param="film"
          label="Kinds of film"
          options={motionCategories}
          noun={["film", "films"]}
          variant="index"
          listClassName="flex flex-col gap-16"
          items={films.map((film) => ({ id: film.id, tags: film.motionCategories, node: <Film film={film} /> }))}
          empty={<p className="type-body-lg max-w-[36ch] text-ink-secondary">Nothing published in this category yet.</p>}
        />
      </Container>
    </Section>
  );
}

function Film({ film }: { film: Project }) {
  const video = film.videos[0]!;
  const tall = video.height > video.width;
  return (
    <article className="flex flex-col gap-5">
      <div className={tall ? "max-w-sm" : undefined}>
        <FilmWithStills stills={splitStills(film).beside} title={film.title}>
          <VideoPlayer title={film.title} video={video} playOnScroll>
            <StaticImage
              src={video.poster.src}
              alt={video.poster.alt}
              fill
              sizes="(min-width: 1024px) 62vw, 92vw"
              className="object-cover"
            />
          </VideoPlayer>
        </FilmWithStills>
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-10">
        <div className="flex flex-col gap-1.5">
          <h3 className="type-h3">{film.title}</h3>
          <p className="type-body max-w-[46ch] text-ink-secondary">{film.description}</p>
          <p className="type-body-sm text-ink-muted">
            {[classificationLabels[film.classification], film.year].filter(Boolean).join(", ")}
          </p>
        </div>
        <TextLink href={`/work/${film.slug}`} className="type-body w-fit shrink-0 py-2">
          About this film<span className="sr-only">: {film.title}</span>
        </TextLink>
      </div>
    </article>
  );
}
