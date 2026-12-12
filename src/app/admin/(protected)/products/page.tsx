import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listOfferingsForAdmin } from "@/features/products/admin-queries";
import { OfferingList } from "@/features/products/components/admin/offering-list";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Products" };

export default function ProductsAdminPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Content</p>
        <h1 className="type-h2">Products</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">
          The offerings and bundles on the Products page: their words, prices, parts, extras and visibility. Every price change is recorded in the activity log.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Offerings />
      </Suspense>
    </div>
  );
}

async function Offerings() {
  await requireAdmin();
  const { offerings, categories, error } = await listOfferingsForAdmin();
  if (error) return <p role="alert" className="type-body rounded-lg border border-danger/40 bg-danger/10 p-card">{error}</p>;
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return (
    <OfferingList
      offerings={offerings.map((o) => ({
        id: o.id,
        slug: o.slug,
        name: o.name,
        kind: o.kind,
        published: o.published,
        featured: o.featured,
        recommended: o.recommended,
        category: (o.category_id && names.get(o.category_id)) || null,
        pricePublic: o.pricing?.public ?? true,
        pricing: o.pricing
          ? {
              model: o.pricing.model,
              amount: o.pricing.amount === null ? null : Number(o.pricing.amount),
              currency: o.pricing.currency,
              originalAmount: o.pricing.original_amount === null ? null : Number(o.pricing.original_amount),
              intervalLabel: o.pricing.interval_label,
              note: o.pricing.note,
            }
          : null,
      }))}
    />
  );
}
