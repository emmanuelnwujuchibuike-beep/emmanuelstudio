import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { controlBase, controlSizes, type ControlSize } from "./field-styles";

interface SelectProps extends Omit<ComponentProps<"select">, "size"> {
  size?: ControlSize;
  placeholder?: string;
}

/**
 * Native <select> — keyboard, screen-reader and mobile-picker support for
 * free. Styled to match the other controls.
 */
export function Select({ size = "md", placeholder, className, children, ...props }: SelectProps) {
  return (
    <div className="relative">
      <select
        className={cn(controlBase, controlSizes[size], "cursor-pointer appearance-none pr-11", className)}
        {...props}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-ink-muted"
      />
    </div>
  );
}
