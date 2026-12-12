import { ArrowUpRight } from "lucide-react";
import type { PreviewState } from "../preview-check";
import type { Screen } from "../types";
import { DeviceScreens } from "./device-screens";
import { PreviewFrame } from "./preview-frame";

/**
 * The project's real website: always a clearly labelled link that opens it in
 * a new tab, plus either the site itself inside the page (where it allows
 * that) or its screens.
 */
export function LivePreview({ preview, screens }: { preview: PreviewState; screens: Screen[] }) {
  const pictures = screens.length ? <DeviceScreens screens={screens} label={preview.label} /> : null;
  const note =
    preview.reason === "blocked-by-site"
      ? `${preview.label} doesn’t allow being shown inside other sites, so here are its screens.`
      : preview.reason === "unreachable"
        ? `${preview.label} couldn’t be reached just now, so here are its screens.`
        : null;
  return (
    <div className="flex flex-col gap-6" data-live-preview data-embeddable={preview.embeddable || undefined}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="type-body max-w-[52ch] text-ink-secondary">
          {preview.label} is a separate, live website. It is not hosted by this portfolio.
        </p>
        <a
          href={preview.url}
          target="_blank"
          rel="noopener noreferrer"
          className="type-body inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-full bg-ink px-6 font-medium text-canvas transition-opacity hover:opacity-90"
          data-external
        >
          Open {preview.label} <ArrowUpRight className="size-4" aria-hidden />
          <span className="sr-only">(opens the live site in a new tab)</span>
        </a>
      </div>
      {preview.embeddable && pictures ? (
        <PreviewFrame url={preview.url} label={preview.label} origins={preview.origins} fallback={pictures} />
      ) : (
        <>
          {pictures}
          {note && pictures ? <p className="type-body-sm text-ink-muted">{note}</p> : null}
        </>
      )}
    </div>
  );
}
