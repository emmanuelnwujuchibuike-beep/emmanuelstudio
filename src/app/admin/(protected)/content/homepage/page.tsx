import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { HomepageEditor } from "@/features/content/components/homepage-editor";
import { getContentForAdmin } from "@/features/content/queries";
import { defaultHomepage } from "@/features/home/content/defaults";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Homepage" };

export default function HomepageContentPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Content</p>
        <h1 className="type-h2">Homepage</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">
          Words, buttons, order and visibility of the homepage sections. Changes are saved as a draft and only reach the site when you publish them.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[60vh] w-full" />}>
        <Editor />
      </Suspense>
    </div>
  );
}

async function Editor() {
  await requireAdmin();
  const state = await getContentForAdmin("homepage");
  if (state.error) return <p role="alert" className="type-body rounded-lg border border-danger/40 bg-danger/10 p-card">{state.error}</p>;
  return (
    <HomepageEditor
      defaults={defaultHomepage}
      draft={state.draft}
      state={{ hasDraft: state.hasDraft, hasLive: state.hasLive, draftUpdatedAt: state.draftUpdatedAt, publishedAt: state.publishedAt }}
    />
  );
}
