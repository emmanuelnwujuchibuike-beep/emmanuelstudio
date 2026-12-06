import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { controlBase, controlSizes, type ControlSize } from "./field-styles";

interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  size?: ControlSize;
}

/** Text input. `ref` is a regular prop in React 19 (works with RHF register). */
export function Input({ size = "md", className, type = "text", ...props }: InputProps) {
  return <input type={type} className={cn(controlBase, controlSizes[size], className)} {...props} />;
}
