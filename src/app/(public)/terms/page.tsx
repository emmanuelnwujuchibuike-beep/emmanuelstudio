import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { InPreparation } from "@/components/shared/in-preparation";
import { buildPageMetadata, getBrand } from "@/features/branding/server";

const page = {
  title: "Terms of service",
  description: "The terms that apply to using this website and its services.",
  path: "/terms",
};

export async function generateMetadata(): Promise<Metadata> {
  return {
    ...buildPageMetadata(await getBrand(), page),
    // Not indexed until the real policy is published.
    robots: { index: false, follow: true },
  };
}

export default function TermsPage() {
  return (
    <>
      <PageIntro eyebrow="Legal" title="Terms of service" />
      <InPreparation primary={null}>This document is being prepared and will be published here before launch.</InPreparation>
    </>
  );
}
