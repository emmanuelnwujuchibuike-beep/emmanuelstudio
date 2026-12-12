import { Play } from "lucide-react";
import Link from "next/link";
import { StaticImage } from "@/components/ui/static-image";
import { cn } from "@/lib/utils";
import { classificationLabels } from "../categories";
import type { Project } from "../types";
import { HoverPreview } from "./hover-preview";
import { ProjectArt } from "./project-art";

interface ProjectCardProps {
  project: Project;
  /** Unique per page. Hidden earlier pages share the document, so built-in art needs its own ids. */
  scope: string;
  /** Larger title, for the piece that leads a section. */
  lead?: boolean;
  /** Load the picture at once, for a card on screen when the page opens. */
  eager?: boolean;
  /** Show the year and tools, when they are known. */
  showFacts?: boolean;
  headingLevel?: "h2" | "h3";
  sizes: string;
  className?: string;
  frameClassName?: string;
  textClassName?: string;
}

/**
 * A project in any list: image-led, or video-led when it has a film. The
 * whole card is one link. Demonstrations always say so.
 */
export function ProjectCard({
  project,
  scope,
  lead = false,
  eager = false,
  showFacts = false,
  headingLevel: Heading = "h3",
  sizes,
  className,
  frameClassName,
  textClassName,
}: ProjectCardProps) {
  const { cover, videos, year, tools, classification } = project;
  const video = videos[0];
  const facts = showFacts ? [year, ...tools].filter(Boolean) : [];
  return (
    <article data-film={video ? "" : undefined} className={cn("group/project relative flex flex-col gap-5", className)}>
      <div className={cn("project-frame relative overflow-clip rounded-sm bg-surface", frameClassName)}>
        <div className={cn("project-media absolute inset-x-0", !video && "-inset-y-[6%]", video && "inset-y-0")}>
          {cover.type === "image" ? (
            <StaticImage
              src={cover.image.src}
              alt={cover.image.alt}
              fill
              sizes={sizes}
              className="object-cover"
              {...(eager ? { loading: "eager", fetchPriority: "high" } : {})}
            />
          ) : (
            <ProjectArt kind={cover.art} scope={scope} />
          )}
        </div>
        {video?.preview ? <HoverPreview src={video.preview} sources={video.previewSources} /> : null}
        {video ? (
          <span
            aria-hidden
            className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-black/70 py-2 pr-4 pl-3 text-[#f2f0eb]"
          >
            <Play className="size-3.5 fill-current" />
            <span className="type-meta">{video.seconds ? formatSeconds(video.seconds) : "Film"}</span>
          </span>
        ) : null}
      </div>
      <div className={cn("flex flex-col gap-2", textClassName)}>
        <p className="type-body-sm text-ink-secondary">
          {project.kind}
          {classification === "demonstration" ? (
            <span className="text-champagne"> (demonstration)</span>
          ) : showFacts ? (
            <span> ({classificationLabels[classification].toLowerCase()})</span>
          ) : null}
        </p>
        <Heading
          className={cn(
            "font-heading font-bold tracking-[-0.02em]",
            lead
              ? "text-[clamp(1.75rem,1.4rem+1.4vw,2.75rem)] leading-[1.05]"
              : "text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] leading-tight",
          )}
        >
          <Link
            href={`/work/${project.slug}`}
            className="transition-colors duration-(--duration-fast) after:absolute after:inset-0 group-hover/project:text-champagne"
          >
            {project.title}
          </Link>
        </Heading>
        <p className="type-body max-w-[42ch] text-ink-secondary">{project.description}</p>
        {facts.length ? <p className="type-meta pt-1 text-ink-muted">{facts.join(", ")}</p> : null}
      </div>
    </article>
  );
}

function formatSeconds(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
