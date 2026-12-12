import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getOfferingForAdmin, listOfferingsForAdmin, promotedComponentIds } from "@/features/products/admin-queries";
import { OfferingEditor } from "@/features/products/components/admin/offering-editor";
import { catalogueMedia } from "@/features/products/media";
import { listProjectsForAdmin } from "@/features/projects/admin-queries";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Edit offering" };

type Params = Promise<{ id: string }>;

export default function EditOfferingPage({ params }: { params: Params }) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/products" className="type-body-sm text-ink-secondary hover:text-ink">
        ← Products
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
  const [offering, list, projects, promoted] = await Promise.all([getOfferingForAdmin(id), listOfferingsForAdmin(), listProjectsForAdmin(), promotedComponentIds(id)]);
  if (!offering) notFound();
  return (
    <>
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Products</p>
        <h1 className="type-h2">{offering.values.name}</h1>
      </div>
      <OfferingEditor
        id={offering.id}
        published={offering.published}
        initial={offering.values}
        categories={list.categories.map((c) => ({ id: c.id, name: c.name }))}
        products={list.offerings.filter((o) => o.kind === "product").map((o) => ({ id: o.id, name: o.name }))}
        projects={projects.rows.filter((r) => r.status !== "archived").map((r) => ({ slug: r.slug, title: r.title }))}
        covers={Object.entries(catalogueMedia).map(([key, m]) => ({ key, alt: m.alt, url: m.image.src }))}
        promoted={promoted}
      />
    </>
  );
}
