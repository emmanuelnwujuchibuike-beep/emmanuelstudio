import { StaticImage } from "@/components/ui/static-image";
import { ProjectArt } from "@/features/projects/components/project-art";
import type { Project } from "@/features/projects/types";
import { cn } from "@/lib/utils";

/**
 * A service's picture: the cover of its first real project, never stock
 * imagery. A service with no project yet shows its verb, set in type.
 */
export function ServiceVisual({
  project,
  verb,
  sizes,
  priority = false,
  className,
}: {
  project: Project | null;
  verb: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const cover = project?.cover;
  const image = cover?.type === "image" ? cover.image : project?.videos[0]?.poster;
  return (
    <span className={cn("service-visual", className)} data-verb={verb.toLowerCase()}>
      {image ? (
        <StaticImage
          src={image.src}
          alt=""
          fill
          sizes={sizes}
          loading={priority ? "eager" : undefined}
          fetchPriority={priority ? "high" : undefined}
          className="object-cover"
        />
      ) : project && cover?.type === "art" ? (
        <ProjectArt kind={cover.art} scope={`service-${project.slug}`} />
      ) : (
        <span aria-hidden className="service-verb">
          {verb}
        </span>
      )}
    </span>
  );
}
