import "@/styles/full.css";
import type { Metadata } from "next";
import { ArrowRight, Info, Plus } from "lucide-react";
import { Reveal } from "@/components/animations/reveal";
import { PipelineCheck } from "@/components/3d/pipeline-check";
import { Container } from "@/components/layout/container";
import { Eyebrow, Section } from "@/components/layout/section";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Divider,
  Skeleton,
  Spinner,
  TextLink,
  Tooltip,
} from "@/components/ui";
import { FormDemo } from "./_components/form-demo";
import { ModalDemo } from "./_components/modal-demo";
import { NavDemo } from "./_components/nav-demo";

/**
 * TEMPORARY design-system verification page (Part 01).
 * Not linked from navigation, not indexed. Remove before launch.
 */
export const metadata: Metadata = {
  title: "Design foundation",
  robots: { index: false, follow: false },
};

const swatchGroups = [
  {
    title: "Surfaces",
    swatches: [
      ["Canvas", "bg-canvas"],
      ["Canvas raised", "bg-canvas-raised"],
      ["Surface", "bg-surface"],
      ["Surface raised", "bg-surface-raised"],
      ["Surface overlay", "bg-surface-overlay"],
    ],
  },
  {
    title: "Ink & lines",
    swatches: [
      ["Ink", "bg-ink"],
      ["Ink secondary", "bg-ink-secondary"],
      ["Ink muted", "bg-ink-muted"],
      ["Line", "bg-line"],
      ["Line strong", "bg-line-strong"],
    ],
  },
  {
    title: "Accents",
    swatches: [
      ["Violet", "bg-violet"],
      ["Electric", "bg-electric"],
      ["Champagne", "bg-champagne"],
      ["Action", "bg-action"],
    ],
  },
  {
    title: "States",
    swatches: [
      ["Success", "bg-success"],
      ["Warning", "bg-warning"],
      ["Danger", "bg-danger"],
    ],
  },
] as const;

const typeScale = [
  ["type-display", "Display", "Precision, made visible."],
  ["type-h1", "Heading 1", "Independent technology studio"],
  ["type-h2", "Heading 2 · section", "Selected work, 2021 — 2026"],
  ["type-h3", "Heading 3 · card", "Platform architecture & delivery"],
  ["type-body-lg", "Body large", "We design and engineer digital products for companies that care about the details others overlook."],
  ["type-body", "Body", "Every engagement begins with a technical audit, a clear scope and a fixed quotation — no surprises, no vague retainers."],
  ["type-nav", "Navigation", "Work   Services   Products   Contact"],
  ["type-label", "Label", "01 — Capabilities"],
  ["type-meta", "Metadata", "2026.12.05 · 14 MIN · v1.0.3"],
] as const;

const spacingTokens = [
  ["section", "py-section", "Vertical rhythm between page sections"],
  ["section-sm", "py-section-sm", "Compact sections, dashboards"],
  ["gutter", "px-gutter", "Container side padding"],
  ["card", "p-card", "Card inner padding"],
  ["component", "gap-component", "Gap between components"],
] as const;

function DemoBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <h3 className="type-label text-ink-muted">{title}</h3>
      {children}
    </div>
  );
}

function ComponentShowcase() {
  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <DemoBlock title="Buttons — variants">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="accent" iconRight={<ArrowRight className="size-4" aria-hidden />}>
            Start a project
          </Button>
        </div>
      </DemoBlock>
      <DemoBlock title="Buttons — sizes & states">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button loading>Saving</Button>
          <Button disabled variant="secondary">
            Disabled
          </Button>
          <Button size="icon" variant="secondary" aria-label="Add item">
            <Plus className="size-4" aria-hidden />
          </Button>
        </div>
      </DemoBlock>
      <DemoBlock title="Links">
        <div className="type-body flex flex-wrap items-center gap-6">
          <TextLink href="/foundation#cards">Underline link</TextLink>
          <TextLink href="/foundation#forms" variant="subtle">
            Subtle link
          </TextLink>
          <TextLink href="/foundation#motion" variant="arrow">
            Arrow link
          </TextLink>
          <ButtonLink href="/" variant="secondary" size="sm">
            Button link
          </ButtonLink>
        </div>
      </DemoBlock>
      <DemoBlock title="Navigation items">
        <NavDemo />
      </DemoBlock>
      <DemoBlock title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="violet">Violet</Badge>
          <Badge tone="electric">Electric</Badge>
          <Badge tone="champagne">Featured</Badge>
          <Badge tone="success" dot>
            Paid
          </Badge>
          <Badge tone="warning" dot>
            Pending
          </Badge>
          <Badge tone="danger" dot>
            Overdue
          </Badge>
        </div>
      </DemoBlock>
      <DemoBlock title="Tooltip & modal">
        <div className="flex flex-wrap items-center gap-4">
          <Tooltip content="Supplementary information only">
            <Button variant="ghost" size="icon" aria-label="More information">
              <Info className="size-4" aria-hidden />
            </Button>
          </Tooltip>
          <ModalDemo />
        </div>
      </DemoBlock>
      <DemoBlock title="Loading states">
        <div className="flex items-center gap-6">
          <Spinner />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
      </DemoBlock>
      <DemoBlock title="Dividers">
        <div className="flex flex-col gap-6">
          <Divider />
          <Divider variant="fade" />
          <Divider label="02" />
        </div>
      </DemoBlock>
    </div>
  );
}

function CardShowcase() {
  return (
    <div className="grid gap-component md:grid-cols-3">
      <Card>
        <CardHeader>
          <Badge tone="violet" className="self-start">
            Solid
          </Badge>
          <CardTitle>Platform engineering</CardTitle>
          <CardDescription>Default card: surface fill, hairline border, top highlight.</CardDescription>
        </CardHeader>
        <CardFooter>
          <TextLink href="/foundation" variant="arrow" className="type-body-sm">
            Details
          </TextLink>
        </CardFooter>
      </Card>
      <Card variant="outline" interactive>
        <CardHeader>
          <Badge className="self-start">Outline · interactive</Badge>
          <CardTitle>Technical audits</CardTitle>
          <CardDescription>Transparent; lifts subtly on hover. Use for lists and grids.</CardDescription>
        </CardHeader>
      </Card>
      <Card variant="feature">
        <CardHeader>
          <Badge tone="champagne" className="self-start">
            Feature
          </Badge>
          <CardTitle>Product strategy</CardTitle>
          <CardDescription>Accent hairline on hover. For the one highlighted item.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

export default function FoundationPage() {
  return (
    <>
      <Section spacing="compact" className="pt-[clamp(6rem,10vw,9rem)]">
        <Container className="flex flex-col gap-8">
          <Eyebrow index="00">Part 01 · Design foundation</Eyebrow>
          <h1 className="type-h1 max-w-[18ch]">
            Cinematic luxury, <span className="type-editorial text-sheen">engineered</span> as a system.
          </h1>
          <p className="type-body-lg max-w-prose text-ink-secondary">
            Temporary verification page for tokens, typography, components, surfaces, motion and
            the 3D pipeline. Not part of the final site.
          </p>
        </Container>
      </Section>

      <Section spacing="compact" aria-labelledby="colour">
        <Container className="flex flex-col gap-10">
          <Eyebrow index="01" id="colour">
            Colour
          </Eyebrow>
          <div className="grid gap-10 md:grid-cols-2">
            {swatchGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-4">
                <h2 className="type-h3">{group.title}</h2>
                <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {group.swatches.map(([name, cls]) => (
                    <li key={name} className="flex flex-col gap-2">
                      <span className={`aspect-square rounded-md border border-line ${cls}`} />
                      <span className="type-meta text-ink-secondary">{name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section spacing="compact" id="typography" aria-labelledby="typography-heading">
        <Container className="flex flex-col gap-10">
          <Eyebrow index="02" id="typography-heading">
            Typography
          </Eyebrow>
          <dl className="flex flex-col divide-y divide-line border-y border-line">
            {typeScale.map(([cls, name, sample]) => (
              <div key={cls} className="grid gap-3 py-6 md:grid-cols-[12rem_1fr] md:items-baseline">
                <dt className="type-meta text-ink-muted">
                  {name}
                  <br />
                  <code className="text-champagne">.{cls}</code>
                </dt>
                <dd className={`${cls} min-w-0 break-words`}>{sample}</dd>
              </div>
            ))}
          </dl>
          <p className="type-h2 max-w-[22ch]">
            Outfit headings, Hanken Grotesk body — <span className="type-editorial text-champagne">lighter weight</span>{" "}
            for emphasis, once per heading at most.
          </p>
        </Container>
      </Section>

      <Section spacing="compact" aria-labelledby="components-heading">
        <Container className="flex flex-col gap-10">
          <Eyebrow index="03" id="components-heading">
            Components · dark surface
          </Eyebrow>
          <ComponentShowcase />
        </Container>
      </Section>

      <Section spacing="compact" id="cards" aria-labelledby="cards-heading">
        <Container className="flex flex-col gap-10">
          <Eyebrow index="04" id="cards-heading">
            Cards
          </Eyebrow>
          <CardShowcase />
        </Container>
      </Section>

      <Section surface="light" aria-labelledby="light-heading">
        <Container className="flex flex-col gap-10">
          <Eyebrow index="05" id="light-heading">
            Light surface · data-surface=&quot;light&quot;
          </Eyebrow>
          <h2 className="type-h2 max-w-[20ch]">
            The same components, re-themed by <span className="type-editorial">scope</span>.
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Badge tone="violet">Violet</Badge>
            <Badge tone="success" dot>
              Active
            </Badge>
          </div>
          <CardShowcase />
        </Container>
      </Section>

      <Section spacing="compact" id="forms" aria-labelledby="forms-heading">
        <Container width="content" className="flex flex-col gap-10">
          <Eyebrow index="06" id="forms-heading">
            Forms · React Hook Form + Zod
          </Eyebrow>
          <Card className="p-[clamp(1.5rem,3vw,3rem)]">
            <FormDemo />
          </Card>
        </Container>
      </Section>

      <Section spacing="compact" aria-labelledby="spacing-heading">
        <Container className="flex flex-col gap-10">
          <Eyebrow index="07" id="spacing-heading">
            Spacing tokens (fluid)
          </Eyebrow>
          <ul className="flex flex-col gap-4">
            {spacingTokens.map(([name, cls, use]) => (
              <li key={name} className="grid items-center gap-3 sm:grid-cols-[10rem_1fr_16rem]">
                <code className="type-meta text-champagne">{cls}</code>
                <span
                  className="block h-3 rounded-xs bg-violet/60"
                  style={{ width: `var(--spacing-${name})` }}
                />
                <span className="type-body-sm text-ink-secondary">{use}</span>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section id="motion" aria-labelledby="motion-heading">
        <Container className="flex flex-col gap-10">
          <Eyebrow index="08" id="motion-heading">
            Motion &amp; 3D pipeline
          </Eyebrow>
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Reveal stagger className="flex flex-col gap-4">
              {["GSAP ScrollTrigger reveal", "Staggered, transform + opacity only", "Skipped for reduced motion", "Reverted on unmount"].map(
                (line) => (
                  <Card key={line} variant="outline" className="type-body py-5">
                    {line}
                  </Card>
                ),
              )}
            </Reveal>
            <div className="flex flex-col gap-3">
              <PipelineCheck className="aspect-square w-full rounded-xl border border-line bg-canvas-raised" />
              <p className="type-meta text-ink-muted">
                Three.js / R3F / Drei pipeline check — lazy-loaded on approach. Not the hero object.
              </p>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
