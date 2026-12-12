import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { MediaLibrary } from "@/features/media/components/media-library";
import { getMediaLibrary, getMediaUsage } from "@/features/media/library";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Media library" };

export default function MediaPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Configuration</p>
        <h1 className="type-h2">Media library</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">
          Every public picture and film the site can use. Customer files are private and stay with their inquiry: they are never listed here.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[60vh] w-full" />}>
        <Library />
      </Suspense>
    </div>
  );
}

async function Library() {
  await requireAdmin();
  const [{ items, error }, usage] = await Promise.all([getMediaLibrary(), getMediaUsage()]);
  return (
    <>
      {error ? <p role="alert" className="type-body-sm text-warning">{error}</p> : null}
      <MediaLibrary items={items} usage={Object.fromEntries(usage)} />
    </>
  );
}
