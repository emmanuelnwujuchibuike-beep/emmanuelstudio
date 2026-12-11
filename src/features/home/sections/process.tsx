import { Container } from "@/components/layout/container";
import { Section } from "@/components/layout/section";
import { cn } from "@/lib/utils";
import { SectionHeading } from "../visuals/section-heading";
import type { HomeSectionProps } from "./types";

/** Thread geometry: one node at each column's left edge, high then low. */
const COLUMN = 200;
const nodeX = (i: number) => i * COLUMN + 10;
const nodeY = (i: number) => (i % 2 ? 128 : 48);

function threadPath(count: number) {
  let d = `M${nodeX(0)} ${nodeY(0)}`;
  for (let i = 1; i < count; i++) {
    const mid = (nodeX(i - 1) + nodeX(i)) / 2;
    d += ` C${mid} ${nodeY(i - 1)} ${mid} ${nodeY(i)} ${nodeX(i)} ${nodeY(i)}`;
  }
  const end = count * COLUMN;
  return `${d} C${end - 90} ${nodeY(count - 1)} ${end - 80} 60 ${end} 60`;
}

/** The engagement as one continuous thread that draws itself on scroll. */
export function Process({ settings, content }: HomeSectionProps) {
  const { steps } = content.process;
  const path = threadPath(steps.length);
  return (
    <Section id="process" aria-labelledby="process-title" className="overflow-clip bg-canvas">
      <Container className="flex flex-col gap-14 lg:gap-20">
        <SectionHeading id="process-title" heading={settings.heading} className="rise max-w-[16ch]" />
        {settings.description ? (
          <p className="type-body-lg max-w-[56ch] text-ink-secondary">{settings.description}</p>
        ) : null}
        <div>
          <svg
            aria-hidden
            viewBox={`0 0 ${steps.length * COLUMN} 160`}
            className="hidden w-full overflow-visible lg:block"
            fill="none"
          >
            <defs>
              <linearGradient id="thread" x1="0" x2="1">
                <stop offset="0" stopColor="#9584ff" />
                <stop offset="0.45" stopColor="#8db5ff" />
                <stop offset="1" stopColor="#d8c6a0" />
              </linearGradient>
            </defs>
            <path d={path} stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1.5" />
            <path className="thread-line" d={path} pathLength={1} stroke="url(#thread)" strokeWidth="3" />
            {steps.map((step, i) => (
              <circle key={step.title} cx={nodeX(i)} cy={nodeY(i)} r="9" fill="var(--canvas)" stroke="#d8c6a0" strokeWidth="2.5" />
            ))}
          </svg>
          <ol
            className="thread-steps relative flex flex-col gap-9 lg:grid lg:gap-0"
            style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
          >
            {steps.map((step, i) => (
              <li
                key={step.title}
                className={cn("relative flex flex-col gap-2 pl-10 lg:pr-3 lg:pl-0", i % 2 ? "lg:pt-3" : "lg:-mt-10")}
              >
                <span
                  aria-hidden
                  className="absolute top-1.5 left-0 size-4 rounded-full border-2 border-champagne bg-canvas lg:hidden"
                />
                <h3 className="type-h3 lg:max-xl:text-[1.0625rem]">{step.title}</h3>
                <p className="type-body text-ink-secondary">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  );
}
