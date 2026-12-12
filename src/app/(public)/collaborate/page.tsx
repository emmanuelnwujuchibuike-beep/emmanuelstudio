import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/layout/page-hero";
import { getBrand } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";
import { InquiryForm } from "@/features/inquiries/components/inquiry-form";
import { InquirySection } from "@/features/inquiries/components/inquiry-section";
import { steps } from "@/features/inquiries/fields";

const page = { title: "Collaborate", description: "Partnerships, joint products and shared technology projects.", path: "/collaborate" };

export async function generateMetadata(): Promise<Metadata> {
  return buildManagedMetadata(await getBrand(), page);
}

export default function Page() {
  return (
    <>
      <PageHero
        art="collaborate"
        eyebrow="Collaborate"
        title={
          <>
            Let’s make <span className="type-editorial">something together</span>
          </>
        }
        lead="Partnerships, joint products and shared technology projects. Tell me the idea and what each of us would bring."
      />
      <InquirySection
        title={
          <>
            Propose a <span className="type-editorial">collaboration</span>
          </>
        }
        next={[
          "Your proposal is saved with a reference you can follow.",
          "I read it and reply with questions or a time to talk.",
          "Terms, shares and responsibilities are agreed in conversation, never assumed.",
          "Sending a proposal is not an agreement on either side.",
        ]}
        footnote={
          <>
            Want to pay for a defined piece of work instead?{" "}
            <Link href="/products" className="text-ink underline decoration-line-strong underline-offset-4 hover:text-champagne">
              See the products
            </Link>
            .
          </>
        }
      >
        <InquiryForm kind="collaboration" steps={steps.collaboration} submitLabel="Send the proposal" />
      </InquirySection>
    </>
  );
}
