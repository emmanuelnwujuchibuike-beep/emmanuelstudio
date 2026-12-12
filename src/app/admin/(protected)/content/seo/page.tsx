import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getBrand } from "@/features/branding/server";
import { SeoEditor } from "@/features/content/components/seo-editor";
import { getContentForAdmin } from "@/features/content/queries";
import { getMediaLibrary } from "@/features/media/library";
import { requireAdmin } from "@/lib/auth/admin";
import { storagePublicUrl } from "@/lib/supabase/storage";

export const metadata: Metadata = { title: "Pages and SEO" };

export default function SeoContentPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Configuration</p>
        <h1 className="type-h2">Pages and SEO</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">How each public page appears in search results and when shared. Projects, offerings and services set theirs in their own editors.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-[60vh] w-full" />}>
        <Editor />
      </Suspense>
    </div>
  );
}

async function Editor() {
  await requireAdmin();
  const [s, library, brand] = await Promise.all([getContentForAdmin("pages"), getMediaLibrary(), getBrand()]);
  if (s.error) return <p role="alert">{s.error}</p>;
  return (
    <SeoEditor
      draft={s.draft}
      media={library.items}
      storageBase={storagePublicUrl("portfolioMedia", "")}
      defaults={{ title: brand.seo.title ?? brand.brandName, description: brand.seo.description ?? brand.shortDescription }}
      state={{ hasDraft: s.hasDraft, hasLive: s.hasLive, draftUpdatedAt: s.draftUpdatedAt, publishedAt: s.publishedAt }}
    />
  );
}
