import { StaticImage } from "@/components/ui/static-image";
import type { Screen } from "../types";

/**
 * Real screens of a website or app, in a laptop-style window and a phone.
 * The window bar names the address, so a picture is never mistaken for the
 * live site.
 */
export function DeviceScreens({ screens, label }: { screens: Screen[]; label?: string }) {
  const desktop = screens.filter((s) => s.device === "desktop");
  const mobile = screens.filter((s) => s.device === "mobile");
  return (
    <div className="grid items-end gap-[clamp(1.5rem,1rem+2vw,3rem)] md:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]" data-screens>
      {desktop.map((s) => (
        <figure key={String(s.image.alt)} className="flex flex-col gap-3">
          <div className="device-desktop">
            <div className="device-bar" aria-hidden>
              {label ?? ""}
            </div>
            <StaticImage
              src={s.image.src}
              alt={s.image.alt}
              width={s.image.width}
              height={s.image.height}
              sizes="(min-width: 768px) 70vw, 92vw"
              className="block h-auto w-full"
            />
          </div>
          {s.caption ? <figcaption className="type-body-sm text-ink-muted">{s.caption}</figcaption> : null}
        </figure>
      ))}
      {mobile.map((s) => (
        <figure key={String(s.image.alt)} className="mx-auto flex w-full max-w-[16rem] flex-col gap-3">
          <div className="device-mobile">
            <StaticImage
              src={s.image.src}
              alt={s.image.alt}
              width={s.image.width}
              height={s.image.height}
              sizes="16rem"
              className="block h-auto w-full"
            />
          </div>
          {s.caption ? <figcaption className="type-body-sm text-ink-muted">{s.caption}</figcaption> : null}
        </figure>
      ))}
    </div>
  );
}
