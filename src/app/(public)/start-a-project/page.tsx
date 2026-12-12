import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
import { getBrand } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";
import { projectChoices, videoChoices } from "@/features/inquiries/choices";
import { InquiryForm } from "@/features/inquiries/components/inquiry-form";
import { InquirySection } from "@/features/inquiries/components/inquiry-section";
import { PathwaySwitch } from "@/features/inquiries/components/pathway-switch";
import { steps } from "@/features/inquiries/fields";

const page = {
  title: "Start a project",
  description: "Commission a website, application, SaaS product or commercial film, from the catalogue or as a custom project.",
  path: "/start-a-project",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildManagedMetadata(await getBrand(), page);
}

export default async function Page() {
  const [projects, videos] = await Promise.all([projectChoices(), videoChoices()]);
  return (
    <>
      <PageHero
        art="start"
        eyebrow="Start a project"
        title={
          <>
            Let’s build <span className="type-editorial">something new</span>
          </>
        }
        lead="Choose from the catalogue or describe something custom. Sending a request commits you to nothing and charges nothing."
      />
      <PathwaySwitch
        videoSlugs={videos.map((v) => v.slug)}
        project={
          <InquirySection
            title={
              <>
                Describe the <span className="type-editorial">project</span>
              </>
            }
            next={[
              "Your request is saved with a reference you can follow.",
              "I read it and reply, usually with questions or a proposal.",
              "Catalogue prices stand as shown; anything custom is quoted first.",
              "Nothing is charged until we’ve agreed the work together.",
            ]}
            footnote={
              <>
                Hiring a developer for a period instead?{" "}
                <Link href="/hire" className="text-ink underline decoration-line-strong underline-offset-4 hover:text-champagne">
                  Hire me
                </Link>
                .
              </>
            }
          >
            <InquiryForm kind="project" steps={steps.project} offerings={projects} submitLabel="Send the request" />
          </InquirySection>
        }
        video={
          <InquirySection
            id="video"
            title={
              <>
                Book a <span className="type-editorial">commercial film</span>
              </>
            }
            next={[
              "Your brief is saved and, if you picked one, a slot is held for you.",
              "I confirm the slot and make a preview first. Nothing is paid yet.",
              "You approve the preview, ask for changes or decline.",
              "After approval a deposit is requested. Production starts once it is verified.",
              "The balance is due on delivery of the final files.",
            ]}
          >
            <InquiryForm kind="video" steps={steps.video} offerings={videos} submitLabel="Send the brief" />
          </InquirySection>
        }
      />
    </>
  );
}
