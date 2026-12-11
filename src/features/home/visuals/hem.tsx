import { cn } from "@/lib/utils";

const EDGE = "M0 92 C 180 30 330 24 520 62 S 860 118 1040 70 S 1330 16 1440 48";

/**
 * The curved, rolled edge a section lays over the one above: the same
 * metallic hem that runs round the hero sculpture's petals. Place it as the
 * first child of a relative section. Takes its colour from the section.
 */
export function Hem({ id, flip = false, className }: { id: string; flip?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden
      data-hem=""
      viewBox="0 0 1440 120"
      preserveAspectRatio="none"
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-[calc(100%-1px)] block h-[clamp(2.5rem,8vw,7.5rem)] w-full max-w-none",
        flip && "-scale-x-100",
        className,
      )}
    >
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="#8db5ff" />
          <stop offset="0.3" stopColor="#f3f0e9" />
          <stop offset="0.55" stopColor="#d8c6a0" />
          <stop offset="0.8" stopColor="#b7abff" />
          <stop offset="1" stopColor="#ebdfc4" />
        </linearGradient>
      </defs>
      <path d={`${EDGE} V121 H0 Z`} fill="var(--canvas)" />
      <path d={EDGE} fill="none" stroke={`url(#${id})`} strokeWidth="3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
