import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { InPreparation } from "@/components/shared/in-preparation";
import { getBrandContactEmail } from "@/features/branding";
import { getBrand } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";

const page = {
  title: "Contact",
  description: "Start a conversation about a new project, product or collaboration.",
  path: "/contact",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildManagedMetadata(await getBrand(), page);
}

export default async function ContactPage() {
  const brand = await getBrand();
  const email = getBrandContactEmail(brand);
  return (
    <>
      <PageHero art="contact"
        index="06"
        eyebrow="Contact"
        title={
          <>
            Let’s talk about <span className="type-editorial">your project</span>
          </>
        }
        lead="Tell me what you’re building, where it stands and what you need."
      >
        {email ? (
          <a
            href={`mailto:${email}`}
            className="type-h3 group inline-flex w-fit max-w-full items-center gap-3 rounded-sm break-all text-ink transition-colors hover:text-champagne"
          >
            {email}
            <ArrowUpRight
              className="size-5 shrink-0 transition-transform duration-(--duration-fast) group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden
            />
          </a>
        ) : null}
      </PageHero>
      <InPreparation primary={null}>The project inquiry form is being prepared and will be available here soon.</InPreparation>
    </>
  );
}
