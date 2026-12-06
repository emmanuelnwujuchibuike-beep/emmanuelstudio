/** Shared control styling for Input, Textarea and Select. */
export const controlBase =
  "w-full rounded-md border border-line-strong bg-canvas-raised px-4 text-ink placeholder:text-ink-muted " +
  "font-sans text-[0.9375rem] leading-normal shadow-[var(--shadow-inset-top)] " +
  "transition-[border-color,box-shadow,background-color] duration-(--duration-fast) ease-out " +
  "hover:border-ink-muted " +
  "focus-visible:outline-none focus-visible:border-champagne focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--focus-ring)_22%,transparent)] " +
  "aria-invalid:border-danger aria-invalid:focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--danger)_25%,transparent)] " +
  "disabled:cursor-not-allowed disabled:opacity-50";

export const controlSizes = {
  sm: "h-9 text-sm",
  md: "h-12",
  lg: "h-14 text-base",
} as const;

export type ControlSize = keyof typeof controlSizes;
