import "@/styles/inquiry.css";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";

interface Props {
  id?: string;
  title: ReactNode;
  /** What happens after sending, in order. */
  next: readonly string[];
  /** Under the steps: a fallback, a link to another pathway… */
  footnote?: ReactNode;
  children: ReactNode;
}

/** A pathway's form beside a plain account of what sending it does and doesn’t do. */
export function InquirySection({ id = "request", title, next, footnote, children }: Props) {
  return (
    <Section aria-labelledby={`${id}-title`} id={id} className="z-1 bg-canvas">
      <Container className="inquiry-section">
        <aside className="flex flex-col gap-6">
          <h2 id={`${id}-title`} className="home-title">
            {title}
          </h2>
          <ol className="track-steps" aria-label="What happens next">
            {next.map((step, i) => (
              <li key={step} data-state="done">
                <span className="type-meta text-champagne" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="type-body-sm">{step}</span>
              </li>
            ))}
          </ol>
          {footnote ? <div className="type-body-sm border-t border-line pt-5 text-ink-secondary">{footnote}</div> : null}
        </aside>
        <div className="min-w-0">{children}</div>
      </Container>
    </Section>
  );
}
