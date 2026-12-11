/*
 * Button class names on their own, without the class-merging library, so
 * Client Components can look like a button for free. Server code should
 * use <Button>, <ButtonLink> or buttonStyles() from "./button".
 */
export type ButtonVariant = "primary" | "secondary" | "ghost" | "accent" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

const base =
  "group/button relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-sans font-medium tracking-[-0.005em] select-none " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-(--duration-fast) ease-out " +
  "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-action text-action-ink hover:bg-action-hover shadow-sm",
  secondary:
    "border border-line-strong bg-transparent text-ink hover:border-ink-muted hover:bg-surface-raised/60",
  ghost: "bg-transparent text-ink-secondary hover:text-ink hover:bg-surface-raised/60",
  // Reserved for the single most important action in a view.
  accent:
    "bg-champagne text-ink-inverse hover:bg-champagne-soft shadow-[0_0_0_1px_var(--champagne),0_8px_30px_-10px_var(--champagne)]",
  danger: "bg-danger text-white hover:opacity-90",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-[0.8125rem]",
  md: "h-11 px-6 text-[0.9375rem]",
  lg: "h-14 px-8 text-base",
  icon: "size-11",
};

export function buttonClasses({ variant = "primary", size = "md" }: { variant?: ButtonVariant; size?: ButtonSize } = {}) {
  return `${base} ${variants[variant]} ${sizes[size]}`;
}
