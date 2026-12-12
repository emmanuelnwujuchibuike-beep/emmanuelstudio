"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Container } from "@/components/layout/container";

/**
 * A project or a commercial film: two forms, one page. ?type=video, or a link
 * to a film offering, opens the booking. Both stay mounted so nothing typed
 * is lost when switching.
 */
export function PathwaySwitch({ project, video, videoSlugs = [] }: { project: ReactNode; video: ReactNode; videoSlugs?: string[] }) {
  const [which, setWhich] = useState<"project" | "video">("project");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const q = new URLSearchParams(window.location.search);
      if (q.get("type") === "video" || videoSlugs.includes(q.get("offering") ?? "")) setWhich("video");
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);
  const choose = (to: "project" | "video") => {
    setWhich(to);
    const url = new URL(window.location.href);
    if (to === "video") url.searchParams.set("type", "video");
    else url.searchParams.delete("type");
    history.replaceState(history.state, "", url);
  };
  return (
    <>
      <Container className="pt-[clamp(2rem,1.5rem+2vw,3.5rem)]">
        <div role="tablist" aria-label="What you’re starting" className="inline-flex flex-wrap gap-1 rounded-full border border-line-strong p-1" data-pathway-switch>
          {(
            [
              ["project", "A project"],
              ["video", "A commercial film"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={which === id}
              aria-controls={`panel-${id}`}
              onClick={() => choose(id)}
              className="min-h-11 rounded-full px-5 text-sm font-medium text-ink-secondary transition-colors aria-selected:bg-champagne aria-selected:text-canvas"
            >
              {label}
            </button>
          ))}
        </div>
      </Container>
      <div role="tabpanel" id="panel-project" aria-labelledby="tab-project" hidden={which !== "project"}>
        {project}
      </div>
      <div role="tabpanel" id="panel-video" aria-labelledby="tab-video" hidden={which !== "video"}>
        {video}
      </div>
    </>
  );
}
