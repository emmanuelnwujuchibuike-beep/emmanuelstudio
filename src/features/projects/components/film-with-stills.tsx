import { getImageProps } from "next/image";
import type { ReactNode } from "react";
import type { MediaImage, Project } from "../types";
import { StillsViewer } from "./stills-viewer";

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

/** The film, large, with its pictures down the side (below it on a phone). Each picture opens large. */
export function FilmWithStills({ stills, title, children }: { stills: MediaImage[]; title: string; children: ReactNode }) {
  if (!stills.length) return children;
  return (
    <div className="grid gap-2 sm:gap-3 lg:grid-cols-[minmax(0,4fr)_minmax(0,1fr)]" data-film-set>
      <div>{children}</div>
      <StillsViewer
        title={title}
        stills={stills.map((still) => ({
          alt: still.alt,
          thumb: getImageProps({ src: still.src, alt: still.alt, fill: true, sizes: "(min-width: 1024px) 18vw, 31vw", className: "object-cover" }).props,
          full: getImageProps({ src: still.src, alt: still.alt, width: 1600, height: 900, sizes: "(min-width: 1024px) 80vw, 96vw", loading: "eager" }).props,
        }))}
      />
    </div>
  );
}
