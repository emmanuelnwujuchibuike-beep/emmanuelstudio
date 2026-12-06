import { cn } from "@/lib/utils";

const sizes = { sm: "size-4 border-[1.5px]", md: "size-6 border-2", lg: "size-9 border-2" };

export function Spinner({
  size = "md",
  label = "Loading",
  className,
}: {
  size?: keyof typeof sizes;
  label?: string;
  className?: string;
}) {
  return (
    <span role="status" className={cn("inline-flex", className)}>
      <span
        aria-hidden
        className={cn(
          "animate-spin-slow rounded-full border-current border-r-transparent opacity-80",
          sizes[size],
        )}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
