import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { HireManager } from "@/features/hiring/components/admin/hire-manager";
import { getHireForAdmin } from "@/features/hiring/queries";
import { getCategories } from "@/features/products/queries";
import { getProjects } from "@/features/projects/queries";
import { getServices } from "@/features/services/queries";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Hire Me" };

export default function HireAdminPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="type-h2">Hire Me</h1>
        <p className="type-body max-w-prose text-ink-secondary">
          How companies can engage you for a period: the arrangements you offer, each package’s budget, period and responsibilities, and what visitors see on /hire. Product prices are not
          set here: they belong to the product catalogue.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Hire />
      </Suspense>
    </div>
  );
}

async function Hire() {
  await requireAdmin();
  const [{ types, packages, settings, error }, categories, projects, services] = await Promise.all([getHireForAdmin(), getCategories(), getProjects(), getServices()]);
  if (error) {
    return (
      <p role="alert" className="type-body max-w-prose rounded-lg border border-danger/40 bg-danger/10 p-card">
        {error}
      </p>
    );
  }
  return (
    <HireManager
      types={types}
      packages={packages}
      settings={settings}
      categories={categories.filter((c) => c.slug !== "bundles").map((c) => ({ slug: c.slug, label: c.name }))}
      projects={projects.map((p) => ({ slug: p.slug, label: p.title }))}
      services={services.map((s) => ({ slug: s.slug, label: s.title }))}
    />
  );
}
