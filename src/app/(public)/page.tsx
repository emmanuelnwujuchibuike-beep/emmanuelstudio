import type { Metadata } from "next";
import { getPublishedContent } from "@/features/content/queries";
import { getHomepage } from "@/features/home/content/queries";
import { HomeSections } from "@/features/home/home-sections";

// Title, description and sharing data come from the brand (root layout).
/** The root layout sets the home title; published SEO edits for "/" replace it. */
export async function generateMetadata(): Promise<Metadata> {
  const edits = (await getPublishedContent("pages")).pages?.["/"];
  const base: Metadata = { alternates: { canonical: "/" } };
  if (!edits) return base;
  return {
    ...base,
    ...(edits.title ? { title: { absolute: edits.title }, openGraph: { title: edits.title }, twitter: { title: edits.title } } : {}),
    ...(edits.description ? { description: edits.description } : {}),
  };
}

/** Homepage: which sections appear, and in what order, is content. */
export default async function HomePage() {
  return <HomeSections content={await getHomepage()} />;
}
