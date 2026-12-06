import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { InPreparation } from "@/components/shared/in-preparation";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = {
  title: "Work",
  description: "Selected projects and case studies — digital products and platforms, designed and engineered end to end.",
  path: "/work",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default function WorkPage() {
  return (
    <>
      <PageIntro
        index="02"
        eyebrow="Work"
        title={
          <>
            Selected <span className="type-editorial">work</span>
          </>
        }
        lead="Projects and case studies — from first idea to production — showing how each product was designed, engineered and delivered."
      />
      <InPreparation>The project showcase and individual case studies are being prepared and will be published here.</InPreparation>
    </>
  );
}
