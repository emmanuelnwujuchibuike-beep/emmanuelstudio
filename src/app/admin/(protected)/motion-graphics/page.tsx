import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoManager } from "@/features/projects/components/admin/video-manager";
import { getVideosForAdmin } from "@/features/projects/queries";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Motion graphics" };

export default function MotionGraphicsPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="type-h2">Motion graphics</h1>
        <p className="type-body max-w-prose text-ink-secondary">
          Videos you add here appear on the Work page, under their category. They are public: anyone can watch them.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Videos />
      </Suspense>
    </div>
  );
}

async function Videos() {
  await requireAdmin();
  const { videos, error } = await getVideosForAdmin();
  if (error) {
    return (
      <p role="alert" className="type-body max-w-prose rounded-lg border border-danger/40 bg-danger/10 p-card">
        {error}
      </p>
    );
  }
  return <VideoManager videos={videos} />;
}
