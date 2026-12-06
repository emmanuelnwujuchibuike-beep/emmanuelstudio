import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Container } from "./container";
import { Eyebrow } from "./section";

interface PageIntroProps {
  /** Small label above the title, e.g. "Work". */
  eyebrow: string;
  /** Optional index shown before the eyebrow, e.g. "02". */
  index?: string;
  title: ReactNode;
  lead?: ReactNode;
  /** Actions or supporting content under the lead. */
  children?: ReactNode;
  className?: string;
}

/**
 * Standard opening block for public pages: eyebrow, the page's single <h1>,
 * and a lead paragraph. Gives every page the same top rhythm under the
 * sticky header.
 */
export function PageIntro({ eyebrow, index, title, lead, children, className }: PageIntroProps) {
  return (
    <Container className={cn("flex flex-col gap-8 pt-[clamp(3rem,2rem+6vw,8rem)] pb-section-sm", className)}>
      <Eyebrow index={index}>{eyebrow}</Eyebrow>
      <h1 className="type-h1 max-w-[18ch]">{title}</h1>
      {lead ? <p className="type-body-lg max-w-[56ch] text-ink-secondary">{lead}</p> : null}
      {children}
    </Container>
  );
}
