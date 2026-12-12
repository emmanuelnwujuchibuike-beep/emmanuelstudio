import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ActivityList } from "@/features/admin/components/activity-list";
import { getRecentActivity, type ActivityItem } from "@/features/admin/dashboard";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Activity log" };

type Search = Promise<{ source?: string }>;
const sources = { content: "Content and prices", inquiry: "Inquiries", brand: "Brand" } as const;

export default function ActivityPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Configuration</p>
        <h1 className="type-h2">Activity log</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">
          Who changed what, recorded by the database itself: publishing, archiving, edits and every price change. Entries can’t be edited or removed from here.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Log searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Log({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const { source } = await searchParams;
  const only = source && source in sources ? [source as ActivityItem["source"]] : undefined;
  const { items, missing } = await getRecentActivity(null, 150, only);
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Filter" className="flex flex-wrap gap-2">
        {[["", "Everything"], ...Object.entries(sources)].map(([key, label]) => (
          <Link
            key={key}
            href={key ? `/admin/activity?source=${key}` : "/admin/activity"}
            aria-current={(source ?? "") === key ? "true" : undefined}
            className="type-body-sm rounded-full border border-line px-3 py-1.5 text-ink-secondary hover:text-ink aria-[current=true]:border-line-accent aria-[current=true]:text-ink"
          >
            {label}
          </Link>
        ))}
      </nav>
      <ActivityList items={items} missing={missing} />
    </div>
  );
}
