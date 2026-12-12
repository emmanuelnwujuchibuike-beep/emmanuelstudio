import type { Metadata } from "next";
import { InquiryPlaceholder } from "@/components/shared/inquiry-placeholder";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = { title: "Start a project", description: "Commission a new website, application or digital product.", path: "/start-a-project" };

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default function Page() {
  return (
    <InquiryPlaceholder art="start" eyebrow="Start a project" title="Let’s build" accent="something new" lead="Commission a new website, application or digital product.">
      The project inquiry form is being prepared and will open here.
    </InquiryPlaceholder>
  );
}
