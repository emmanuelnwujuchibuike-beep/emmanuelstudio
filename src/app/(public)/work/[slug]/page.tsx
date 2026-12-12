import "@/styles/work.css";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildPageMetadata, getBrand } from "@/features/branding/server";
import { coverOf, isSubstantive } from "@/features/projects/case-study";
import { ProjectView } from "@/features/projects/components/project-view";
import { getProject, getProjects } from "@/features/projects/queries";

type Props = PageProps<"/work/[slug]">;

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}


export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await getProject((await params).slug);
  if (!project) return { title: "Project not found" };
  const seoImage = project.seo?.image;
  const cover =
    typeof seoImage === "object"
      ? { url: seoImage.src, width: seoImage.width, height: seoImage.height }
      : typeof seoImage === "string"
        ? { url: seoImage, width: 1200, height: 630 }
        : coverOf(project);
  return {
    ...buildPageMetadata(await getBrand(), {
      title: project.seo?.title ?? project.title,
      description: project.seo?.description ?? project.description,
      path: `/work/${project.slug}`,
      image: cover?.url ?? null,
      imageSize: cover ? { width: cover.width, height: cover.height } : undefined,
    }),
    // Indexed when there is a real story to read; thin pages stay out of search.
    ...(isSubstantive(project) ? {} : { robots: { index: false } }),
  };
}

export default async function ProjectPage({ params }: Props) {
  const project = await getProject((await params).slug);
  if (!project) notFound();
  return <ProjectView project={project} />;
}
