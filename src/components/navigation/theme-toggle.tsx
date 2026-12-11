"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";

type Choice = "auto" | "light" | "dark";

function subscribe(onChange: () => void) {
  addEventListener("theme", onChange);
  addEventListener("storage", onChange);
  const device = matchMedia("(prefers-color-scheme: dark)");
  device.addEventListener("change", onChange);
  return () => {
    removeEventListener("theme", onChange);
    removeEventListener("storage", onChange);
    device.removeEventListener("change", onChange);
  };
}

function read(): Choice {
  try {
    const saved = localStorage.getItem("theme");
    return saved === "light" || saved === "dark" ? saved : "auto";
  } catch {
    return "auto";
  }
}

/** The script in the root layout listens for "theme" and repaints. */
function choose(choice: Choice) {
  try {
    if (choice === "auto") localStorage.removeItem("theme");
    else localStorage.setItem("theme", choice);
  } catch {
    /* Storage is blocked: the device's own setting stays in charge. */
  }
  dispatchEvent(new Event("theme"));
}

const labels: [Choice, string][] = [
  ["auto", "Device"],
  ["light", "Light"],
  ["dark", "Dark"],
];

/** For the menu: follow the device, or always light, or always dark. */
export function ThemeChoice() {
  const choice = useSyncExternalStore(subscribe, read, () => "auto" as Choice);
  return (
    <fieldset>
      <legend className="type-body-sm pb-2 text-ink-secondary">Appearance</legend>
      <div className="grid grid-cols-3 rounded-full border border-line-strong p-1">
        {labels.map(([value, label]) => (
          <label
            key={value}
            className="type-body-sm flex min-h-11 cursor-pointer items-center justify-center rounded-full has-checked:bg-action has-checked:text-action-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-ring)"
          >
            <input type="radio" name="appearance" value={value} checked={choice === value} onChange={() => choose(value)} className="sr-only" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** For the wide header: one button that switches. */
export function ThemeSwitch() {
  return (
    <button
      type="button"
      onClick={() => choose(document.documentElement.dataset.theme === "dark" ? "light" : "dark")}
      className="grid size-11 cursor-pointer place-items-center rounded-full text-ink transition-colors duration-(--duration-fast) hover:bg-ink/10"
    >
      <Sun className="hidden size-[1.125rem] in-data-[theme=dark]:block" strokeWidth={1.75} aria-hidden />
      <Moon className="size-[1.125rem] in-data-[theme=dark]:hidden" strokeWidth={1.75} aria-hidden />
      <span className="sr-only">Switch between light and dark</span>
    </button>
  );
}
