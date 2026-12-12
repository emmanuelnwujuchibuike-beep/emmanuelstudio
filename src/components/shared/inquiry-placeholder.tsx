import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { PageHero, type HeroArt } from "@/components/layout/page-hero";
import { PageIntro } from "@/components/layout/page-intro";
import { InPreparation } from "@/components/shared/in-preparation";
import { getBrandContactEmail } from "@/features/branding";
import { getBrand } from "@/features/branding/server";

interface InquiryPlaceholderProps {
  eyebrow: string;
  title: string;
  accent: string;
  lead: string;
  children: ReactNode;
  /** A rendered room behind the opening (pathway pages). */
  art?: HeroArt;
}

/** Landing page for an inquiry route whose form a later stage builds. */
export async function InquiryPlaceholder({ eyebrow, title, accent, lead, children, art }: InquiryPlaceholderProps) {
  const email = getBrandContactEmail(await getBrand());
  return (
    <>
      <Intro
        art={art}
        eyebrow={eyebrow}
        title={
          <>
            {title} <span className="type-editorial">{accent}</span>
          </>
        }
        lead={lead}
      >
        {email ? (
          <a
            href={`mailto:${email}?subject=${encodeURIComponent(eyebrow)}`}
            className="type-h3 inline-flex w-fit max-w-full items-center gap-3 rounded-sm break-all text-ink transition-colors hover:text-champagne"
          >
            {email}
            <ArrowUpRight className="size-5 shrink-0" aria-hidden />
          </a>
        ) : null}
      </Intro>
      <InPreparation primary={null}>{children}</InPreparation>
    </>
  );
}

/** The pathway pages open on their rendered room; the others keep the plain intro. */
function Intro({ art, ...props }: Omit<Parameters<typeof PageIntro>[0], "index"> & { art?: HeroArt }) {
  return art ? <PageHero art={art} {...props} /> : <PageIntro {...props} />;
}
