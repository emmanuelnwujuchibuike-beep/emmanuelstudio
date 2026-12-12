import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { InPreparation } from "@/components/shared/in-preparation";
import { getBrand } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrand();
  return buildManagedMetadata(brand, {
    title: "About",
    description: brand.aboutDescription ?? brand.shortDescription,
    path: "/about",
  });
}

export default async function AboutPage() {
  const brand = await getBrand();
  return (
    <>
      <PageHero art="about"
        index="05"
        eyebrow="About"
        title={
          <>
            {brand.brandName}
            {brand.professionalTitle ? (
              <span className="type-editorial block text-ink-secondary">{brand.professionalTitle}</span>
            ) : null}
          </>
        }
        lead={brand.aboutDescription ?? brand.shortDescription}
      />
      <InPreparation>The full story — background, approach and the people behind the studio — is being prepared.</InPreparation>
    </>
  );
}
