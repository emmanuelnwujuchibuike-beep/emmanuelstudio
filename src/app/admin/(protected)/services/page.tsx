import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getOfferings } from "@/features/products/queries";
import { getProjects } from "@/features/projects/queries";
import { ServiceManager } from "@/features/services/components/admin/service-manager";
import { getServicesForAdmin } from "@/features/services/queries";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Services" };

export default function ServicesAdminPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="type-h2">Services</h1>
        <p className="type-body max-w-prose text-ink-secondary">
          The pages under /services: their words, order and visibility, and the projects and catalogue offerings each one links to. Prices are not set here: they belong to the product catalogue.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Services />
      </Suspense>
    </div>
  );
}

async function Services() {
  await requireAdmin();
  const [{ services, error }, projects, offerings] = await Promise.all([getServicesForAdmin(), getProjects(), getOfferings()]);
  if (error) {
    return (
      <p role="alert" className="type-body max-w-prose rounded-lg border border-danger/40 bg-danger/10 p-card">
        {error}
      </p>
    );
  }
  return (
    <ServiceManager
      services={services}
      projects={projects.map((p) => ({ slug: p.slug, label: p.title }))}
      products={offerings.map((o) => ({ slug: o.slug, label: o.name }))}
    />
  );
}
