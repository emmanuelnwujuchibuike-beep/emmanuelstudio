import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { getBrand } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";
import { InquiryForm } from "@/features/inquiries/components/inquiry-form";
import { InquirySection } from "@/features/inquiries/components/inquiry-section";
import { steps } from "@/features/inquiries/fields";

const page = { title: "Improve a product", description: "Repair, redesign, upgrade or maintain a website or application you already have.", path: "/improve" };

export async function generateMetadata(): Promise<Metadata> {
  return buildManagedMetadata(await getBrand(), page);
}

export default function Page() {
  return (
    <>
      <PageHero
        art="improve"
        eyebrow="Improve a product"
        title={
          <>
            Make what you have <span className="type-editorial">better</span>
          </>
        }
        lead="Repair, redesign, upgrade or maintain a website or application you already have."
      />
      <InquirySection
        title={
          <>
            Tell me about <span className="type-editorial">your product</span>
          </>
        }
        next={[
          "Your request is saved with a reference you can follow.",
          "I look at the product and reply with what I’d change, and what it would take.",
          "Screenshots and documents you add are kept private.",
          "Nothing is charged until we’ve agreed the work together.",
        ]}
      >
        <InquiryForm kind="improvement" steps={steps.improvement} submitLabel="Send the request" />
      </InquirySection>
    </>
  );
}
