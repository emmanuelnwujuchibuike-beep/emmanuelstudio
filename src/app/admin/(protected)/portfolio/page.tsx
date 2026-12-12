import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listProjectsForAdmin } from "@/features/projects/admin-queries";
import { ProjectList } from "@/features/projects/components/admin/project-list";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Portfolio" };

type Search = Promise<{ status?: string }>;

export default function PortfolioAdminPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Content</p>
        <h1 className="type-h2">Portfolio</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">
          The projects on the Work page: their words, pictures, films, order and visibility. Films uploaded under Motion graphics appear alongside these.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Projects searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Projects({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const [{ status }, { rows, error }] = await Promise.all([searchParams, listProjectsForAdmin()]);
  if (error) {
    return (
      <p role="alert" className="type-body rounded-lg border border-warning/40 bg-warning/10 p-card">
        {error}
      </p>
    );
  }
  const filter = status && ["published", "draft", "archived"].includes(status) ? status : "all";
  return (
    <ProjectList
      filter={filter}
      projects={rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        category: r.category,
        status: r.status,
        featured: r.featured_order == null ? null : Number(r.featured_order),
        homepage: r.homepage_order == null ? null : Number(r.homepage_order),
        updatedAt: r.updated_at,
      }))}
    />
  );
}
