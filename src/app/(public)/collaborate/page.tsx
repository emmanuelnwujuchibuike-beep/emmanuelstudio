import type { Metadata } from "next";
import { InquiryPlaceholder } from "@/components/shared/inquiry-placeholder";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = { title: "Collaborate", description: "Partnerships, joint products and shared technology projects.", path: "/collaborate" };

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default function Page() {
  return (
    <InquiryPlaceholder art="collaborate" eyebrow="Collaborate" title="Let’s make" accent="something together" lead="Partnerships, joint products and shared technology projects.">
      The collaboration inquiry form is being prepared and will open here.
    </InquiryPlaceholder>
  );
}
