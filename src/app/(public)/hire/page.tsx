import type { Metadata } from "next";
import { InquiryPlaceholder } from "@/components/shared/inquiry-placeholder";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = { title: "Hire me", description: "Hire for a complete project, a regular engagement or a single hour of advice.", path: "/hire" };

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default function Page() {
  return (
    <InquiryPlaceholder eyebrow="Hire me" title="Hire me" accent="your way" lead="Hire for a complete project, a regular engagement or a single hour of advice.">
      Hiring packages and the inquiry form are being prepared and will open here.
    </InquiryPlaceholder>
  );
}
