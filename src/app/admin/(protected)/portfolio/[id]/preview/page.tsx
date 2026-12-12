import "@/styles/work.css";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getProjectRow } from "@/features/projects/admin-queries";
import { ProjectView } from "@/features/projects/components/project-view";
import { rowToProject } from "@/features/projects/stored";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

type Params = Promise<{ id: string }>;

/** The saved project exactly as its public page would show it, whatever its status. Admins only. */
export default function PreviewProjectPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<Skeleton className="h-[70vh] w-full" />}>
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;
  const row = await getProjectRow(id);
  if (!row) notFound();
  const project = { ...rowToProject(row), status: "published" as const, visibility: "public" as const };
  const banner = (
    <div role="note" className="mb-8 flex flex-wrap items-center gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4" data-preview-banner>
      <strong className="type-body-sm">Preview of the saved {row.status === "published" ? "published" : row.status} version.</strong>
      <span className="type-body-sm text-ink-secondary">{row.status === "published" ? "This is what visitors see." : "Visitors can’t see this page."}</span>
      <Link href={`/admin/portfolio/${row.id}`} className="type-body-sm ml-auto underline underline-offset-4">
        Back to the editor
      </Link>
    </div>
  );
  return <ProjectView project={project} banner={banner} />;
}
