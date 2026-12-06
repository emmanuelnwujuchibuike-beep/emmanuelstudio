import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { InPreparation } from "@/components/shared/in-preparation";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = {
  title: "Products",
  description: "Digital products, tools and templates built by the studio.",
  path: "/products",
};

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata(await getBrand(), page);
}

export default function ProductsPage() {
  return (
    <>
      <PageIntro
        index="03"
        eyebrow="Products"
        title={
          <>
            Products, <span className="type-editorial">built to be used</span>
          </>
        }
        lead="Digital products, tools and templates developed in the studio and available to use or license."
      />
      <InPreparation>The product catalogue is being prepared and will be published here.</InPreparation>
    </>
  );
}
