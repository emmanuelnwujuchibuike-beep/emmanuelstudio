import type { Metadata } from "next";
import { PageHero } from "@/components/layout/page-hero";
import { InPreparation } from "@/components/shared/in-preparation";
import { getBrand } from "@/features/branding/server";
import { buildManagedMetadata } from "@/features/content/metadata";

const page = {
  title: "Terms of service",
  description: "The terms that apply to using this website and its services.",
  path: "/terms",
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...(await buildManagedMetadata(await getBrand(), page)),
    // Not indexed until the real policy is published.
    robots: { index: false, follow: true },
  };
}

export default function TermsPage() {
  return (
    <>
      <PageHero art="legal" eyebrow="Legal" title="Terms of service" />
      <InPreparation primary={null}>This document is being prepared and will be published here before launch.</InPreparation>
    </>
  );
}
