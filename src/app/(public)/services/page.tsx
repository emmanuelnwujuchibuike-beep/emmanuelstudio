import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { InPreparation } from "@/components/shared/in-preparation";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = {
  title: "Services",
  description: "Design, engineering and technology consulting for digital products and platforms.",
  path: "/services",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default function ServicesPage() {
  return (
    <>
      <PageIntro
        index="04"
        eyebrow="Services"
        title={
          <>
            How I can <span className="type-editorial">help</span>
          </>
        }
        lead="Design, engineering and technology consulting for teams and founders building digital products."
      />
      <InPreparation>Detailed services and engagement options are being prepared and will be published here.</InPreparation>
    </>
  );
}
