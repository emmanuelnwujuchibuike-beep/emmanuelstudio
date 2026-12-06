import { cn } from "@/lib/utils";

interface DividerProps {
  variant?: "solid" | "fade";
  orientation?: "horizontal" | "vertical";
  /** Optional centred label, e.g. a section index "02". */
  label?: string;
  className?: string;
}

export function Divider({
  variant = "solid",
  orientation = "horizontal",
  label,
  className,
}: DividerProps) {
  if (orientation === "vertical") {
    return <span role="separator" aria-orientation="vertical" className={cn("w-px self-stretch bg-line", className)} />;
  }
  if (label) {
    return (
      <div role="separator" className={cn("flex items-center gap-4", className)}>
        <span className="h-px flex-1 bg-line" />
        <span className="type-meta text-ink-muted">{label}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
    );
  }
  return (
    <hr
      className={cn(variant === "fade" ? "hairline-fade" : "h-px border-0 bg-line", className)}
    />
  );
}
