import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/utils";

const widths = {
  site: "max-w-site",
  content: "max-w-content",
  prose: "max-w-prose",
  full: "max-w-none",
} as const;

interface ContainerProps extends ComponentProps<"div"> {
  as?: ElementType;
  width?: keyof typeof widths;
}

/** Centred, fluid-gutter content wrapper. The single source of page width. */
export function Container({ as: Tag = "div", width = "site", className, ...props }: ContainerProps) {
  return <Tag className={cn("mx-auto w-full px-gutter", widths[width], className)} {...props} />;
}
