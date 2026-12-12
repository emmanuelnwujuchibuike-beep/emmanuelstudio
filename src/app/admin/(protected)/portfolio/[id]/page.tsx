import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getMediaLibrary } from "@/features/media/library";
import { getProjectRow, listProjectsForAdmin } from "@/features/projects/admin-queries";
import { ProjectEditor, type ProjectForm } from "@/features/projects/components/admin/project-editor";
import { requireAdmin } from "@/lib/auth/admin";
import { storagePublicUrl } from "@/lib/supabase/storage";

export const metadata: Metadata = { title: "Edit project" };

type Params = Promise<{ id: string }>;

export default function EditProjectPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/portfolio" className="type-body-sm text-ink-secondary hover:text-ink">
        ← Portfolio
      </Link>
      <Suspense fallback={<Skeleton className="h-[60vh] w-full" />}>
        <Editor params={params} />
      </Suspense>
    </div>
  );
}

async function Editor({ params }: { params: Params }) {
  await requireAdmin();
  const { id } = await params;
  const [row, all, library] = await Promise.all([getProjectRow(id), listProjectsForAdmin(), getMediaLibrary()]);
  if (!row) notFound();
  const seo = (row.seo ?? {}) as { title?: string | null; description?: string | null; image?: string | null };
  const initial = {
    slug: row.slug,
    title: row.title,
    description: row.description,
    kind: row.kind,
    category: row.category,
    motion_categories: row.motion_categories,
    classification: row.classification,
    year: row.year,
    tools: row.tools,
    featured_order: row.featured_order == null ? null : Number(row.featured_order),
    homepage_order: row.homepage_order == null ? null : Number(row.homepage_order),
    cover: row.cover,
    videos: row.videos,
    story: row.story,
    film: row.film,
    features: row.features,
    screens: row.screens,
    preview: row.preview,
    related_slugs: row.related_slugs,
    seo: { title: seo.title ?? null, description: seo.description ?? null, image: seo.image ?? null },
  } as unknown as ProjectForm;
  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Portfolio</p>
        <h1 className="type-h2">{row.title}</h1>
      </div>
      <ProjectEditor
        id={row.id}
        status={row.status}
        initial={initial}
        media={library.items}
        storageBase={storagePublicUrl("portfolioMedia", "")}
        others={all.rows.filter((r) => r.id !== row.id && r.status !== "archived").map((r) => ({ slug: r.slug, title: r.title }))}
      />
    </>
  );
}
