"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * The header is transparent, so its text must suit whatever is beneath it.
 * Watches which section crosses the header's middle (an observer, not a
 * scroll listener) and tells the header whether that section is light or dark.
 */
export function HeaderTone() {
  const pathname = usePathname();

  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".site-header");
    if (!header) return;
    let watchers: IntersectionObserver[] = [];

    const update = () => {
      const y = header.offsetHeight / 2;
      // A section starts at its curved edge, if it has one.
      const hem = [...document.querySelectorAll("[data-hem]")].find((el) => {
        const box = el.getBoundingClientRect();
        return box.top + box.height * 0.55 <= y && box.bottom > y;
      });
      const under =
        hem ?? document.elementsFromPoint(innerWidth / 2, y).find((el) => !header.contains(el)) ?? document.body;
      const scope = under.closest("[data-surface]") ?? document.documentElement;
      header.style.setProperty("--under", getComputedStyle(scope).getPropertyValue("--canvas"));
      header.dataset.tone = getComputedStyle(scope).colorScheme.includes("dark") ? "dark" : "light";
    };
    const watch = () => {
      for (const watcher of watchers) watcher.disconnect();
      const hems = document.querySelectorAll("[data-hem]");
      const y = Math.round(header.offsetHeight / 2);
      const halfHem = Math.round((hems[0]?.clientHeight ?? 0) * 0.55);
      watchers = [y, y - halfHem].map((line) => new IntersectionObserver(update, { rootMargin: `${-line}px 0px ${line + 1 - innerHeight}px` }));
      for (const section of document.querySelectorAll("main section, main [data-surface], footer")) watchers[0]!.observe(section);
      for (const hem of hems) watchers[1]!.observe(hem);
      update();
    };
    watch();
    // Once more after the page transition and late sections have settled.
    const settle = setTimeout(watch, 700);
    addEventListener("theme", update);
    addEventListener("resize", watch);
    const device = matchMedia("(prefers-color-scheme: dark)");
    device.addEventListener("change", update);
    return () => {
      clearTimeout(settle);
      for (const watcher of watchers) watcher.disconnect();
      removeEventListener("theme", update);
      removeEventListener("resize", watch);
      device.removeEventListener("change", update);
    };
  }, [pathname]);

  return null;
}
