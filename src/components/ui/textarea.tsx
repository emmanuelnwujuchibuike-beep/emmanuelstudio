import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { controlBase } from "./field-styles";

export function Textarea({ className, rows = 5, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      rows={rows}
      className={cn(controlBase, "min-h-28 resize-y py-3 [field-sizing:content] max-h-96", className)}
      {...props}
    />
  );
}
