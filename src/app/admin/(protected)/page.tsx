import type { Metadata } from "next";
import { ArrowRight, Palette } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Overview" };

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<Skeleton className="h-40 max-w-xl" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Administration</p>
        <h1 className="type-h2">Overview</h1>
      </div>
      <Link
        href="/admin/brand"
        className="group flex max-w-xl items-center gap-5 rounded-lg border border-line bg-surface p-card transition-colors hover:border-line-accent"
      >
        <Palette className="size-6 text-champagne" aria-hidden />
        <span className="flex flex-1 flex-col gap-1">
          <span className="type-h3">Brand identity</span>
          <span className="type-body-sm text-ink-secondary">Name, assets, contact, SEO and regional settings.</span>
        </span>
        <ArrowRight className="size-5 text-ink-muted transition-transform group-hover:translate-x-1" aria-hidden />
      </Link>
      <p className="type-body-sm text-ink-muted">More sections arrive in later stages.</p>
    </div>
  );
}
