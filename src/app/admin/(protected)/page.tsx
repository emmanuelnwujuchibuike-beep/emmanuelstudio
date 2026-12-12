import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ActivityList } from "@/features/admin/components/activity-list";
import { getDashboardMetrics, getRecentActivity } from "@/features/admin/dashboard";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Dashboard" };

export default function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Administration</p>
        <h1 className="type-h2">Dashboard</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">What needs attention, what is live, and what changed recently. Every number opens the list behind it.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Metrics />
      </Suspense>
      <section className="flex flex-col gap-4" aria-labelledby="recent-activity">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="recent-activity" className="type-h3">
            Recent activity
          </h2>
          <Link href="/admin/activity" className="type-body-sm text-ink-secondary underline-offset-4 hover:text-ink hover:underline">
            Full log
          </Link>
        </div>
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <Recent />
        </Suspense>
      </section>
    </div>
  );
}

async function Metrics() {
  await requireAdmin();
  const groups = await getDashboardMetrics();
  if (!groups) return <p role="alert">Supabase is not configured.</p>;
  return (
    <div className="flex flex-col gap-8" data-dashboard-metrics>
      {groups.map((group) => (
        <section key={group.title} className="flex flex-col gap-3" aria-label={group.title}>
          <h2 className="type-label text-ink-muted">{group.title}</h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            {group.metrics.map((m) => (
              <li key={m.label}>
                <Link
                  href={m.href}
                  className="group flex h-full flex-col gap-2 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-line-accent"
                  data-metric={m.label}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-heading text-3xl leading-none tabular-nums">{m.value ?? "—"}</span>
                    <ArrowUpRight className="size-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
                  </span>
                  <span className="type-body-sm text-ink">{m.label}</span>
                  {m.hint ? <span className="type-meta text-ink-muted">{m.hint}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

async function Recent() {
  await requireAdmin();
  const { items, missing } = await getRecentActivity(null, 12);
  return <ActivityList items={items} missing={missing} />;
}
