import type { ReactNode } from "react";
import { StaticImage } from "@/components/ui/static-image";
import type { MediaImage, Project } from "../types";

/** How many pictures stand beside a film. */
const BESIDE = 3;

/**
 * The pictures to show beside a project's main film, and the rest. Any film
 * qualifies, wherever it was added, once it is wide and has enough pictures.
 */
export function splitStills(project: Project): { beside: MediaImage[]; rest: MediaImage[] } {
  const film = project.videos[0];
  const stills = project.story?.gallery ?? [];
  return film && film.width > film.height && stills.length >= BESIDE
    ? // Another cut needs company further down, so it keeps the pictures too.
      { beside: stills.slice(0, BESIDE), rest: stills.length > BESIDE ? stills.slice(BESIDE) : project.videos.length > 1 ? stills : [] }
    : { beside: [], rest: stills };
}

/** The film, large, with its pictures down the side (below it on a phone). */
export function FilmWithStills({ stills, children }: { stills: MediaImage[]; children: ReactNode }) {
  if (!stills.length) return children;
  return (
    <div className="grid gap-2 sm:gap-3 lg:grid-cols-[minmax(0,4fr)_minmax(0,1fr)]" data-film-set>
      <div>{children}</div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-1 lg:grid-rows-3">
        {stills.map((still, i) => (
          <div key={i} className="relative aspect-[4/3] overflow-hidden rounded-sm bg-surface lg:aspect-auto">
            <StaticImage
              src={still.src}
              alt={still.alt}
              fill
              sizes="(min-width: 1024px) 18vw, 31vw"
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
