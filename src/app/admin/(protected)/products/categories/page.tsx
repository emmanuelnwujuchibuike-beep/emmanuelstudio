import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listOfferingsForAdmin } from "@/features/products/admin-queries";
import { CategoryManager } from "@/features/products/components/admin/category-manager";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Product categories" };

export default function CategoriesPage() {
  return (
    <div className="flex flex-col gap-8">
      <Link href="/admin/products" className="type-body-sm text-ink-secondary hover:text-ink">
        ← Products
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="type-h2">Product categories</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">The filters on the Products page. A category with offerings in it can be hidden but not deleted.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Categories />
      </Suspense>
    </div>
  );
}

async function Categories() {
  await requireAdmin();
  const { offerings, categories, error } = await listOfferingsForAdmin();
  if (error) return <p role="alert">{error}</p>;
  return <CategoryManager categories={categories.map((c) => ({ ...c, count: offerings.filter((o) => o.category_id === c.id).length }))} />;
}
