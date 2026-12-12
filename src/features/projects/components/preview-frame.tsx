"use client";

import { Monitor, Smartphone } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

const DESKTOP = { width: 1280, height: 800 };
const PHONE = { width: 390, height: 780 };

/**
 * A live website inside the page, at desktop or phone size. Shown only where
 * the site allows framing by this address (checked on the server); anywhere else,
 * such as a preview deployment, the screens are shown instead. Nothing loads
 * until the visitor asks for it.
 */
export function PreviewFrame({ url, label, origins, fallback }: { url: string; label: string; origins: string[]; fallback: ReactNode }) {
  const [here, setHere] = useState<boolean | null>(null);
  const [live, setLive] = useState(false);
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  // The site allows this portfolio's own address only.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setHere(origins.includes(window.location.origin));
  }, [origins]);

  useEffect(() => {
    const element = box.current;
    if (!element || device !== "desktop") return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry!.contentRect.width / DESKTOP.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, [device, live]);

  if (here === false) return fallback;

  if (!live) {
    return (
      <div className="flex flex-col gap-4">
        {fallback}
        <button
          type="button"
          onClick={() => setLive(true)}
          disabled={here === null}
          className="type-body inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-full border border-line-strong px-5 transition-colors hover:border-ink-muted disabled:opacity-60"
        >
          Try {label} here, live
        </button>
      </div>
    );
  }

  const size = device === "desktop" ? DESKTOP : PHONE;
  return (
    <div className="preview-frame flex flex-col gap-4" data-preview-live>
      <div role="group" aria-label="Preview size" className="filter-chips">
        {(
          [
            ["desktop", "Desktop", Monitor],
            ["phone", "Phone", Smartphone],
          ] as const
        ).map(([id, name, Icon]) => (
          <button key={id} type="button" aria-pressed={device === id} onClick={() => setDevice(id)} className="filter-choice">
            <Icon className="size-4" aria-hidden /> {name}
          </button>
        ))}
      </div>
      {device === "desktop" ? (
        <div className="device-desktop">
          <div className="device-bar">{label}</div>
          <div ref={box} style={{ height: size.height * scale }} className="relative overflow-hidden">
            <iframe
              src={url}
              title={`${label}, the live website`}
              width={size.width}
              height={size.height}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
              style={{ width: size.width, height: size.height, transform: `scale(${scale})`, transformOrigin: "0 0" }}
            />
          </div>
        </div>
      ) : (
        <div className="device-mobile mx-auto w-full max-w-[24.5rem]">
          <iframe
            src={url}
            title={`${label}, the live website on a phone`}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
            style={{ height: size.height }}
          />
        </div>
      )}
    </div>
  );
}
