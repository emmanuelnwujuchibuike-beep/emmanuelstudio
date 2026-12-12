import type { Metadata } from "next";
import { InquiryPlaceholder } from "@/components/shared/inquiry-placeholder";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = { title: "Improve a product", description: "Repair, redesign, upgrade or maintain a website or application you already have.", path: "/improve" };

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default function Page() {
  return (
    <InquiryPlaceholder art="improve" eyebrow="Improve a product" title="Make what you have" accent="better" lead="Repair, redesign, upgrade or maintain a website or application you already have.">
      The product review form is being prepared and will open here.
    </InquiryPlaceholder>
  );
}
