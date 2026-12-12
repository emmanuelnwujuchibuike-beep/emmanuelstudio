import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { footerColumns } from "@/config/navigation";
import { FooterEditor } from "@/features/content/components/navigation-editor";
import { getContentForAdmin } from "@/features/content/queries";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Footer" };

export default function FooterContentPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">Content</p>
        <h1 className="type-h2">Navigation and footer</h1>
      </div>
      <Suspense fallback={<Skeleton className="h-[50vh] w-full" />}>
        <Editor />
      </Suspense>
    </div>
  );
}

async function Editor() {
  await requireAdmin();
  const s = await getContentForAdmin("footer");
  if (s.error) return <p role="alert">{s.error}</p>;
  return (
    <FooterEditor
      defaults={footerColumns.map((c) => ({ title: c.title, links: c.links.map((l) => ({ label: l.label, href: l.href })) }))}
      draft={s.draft}
      state={{ hasDraft: s.hasDraft, hasLive: s.hasLive, draftUpdatedAt: s.draftUpdatedAt, publishedAt: s.publishedAt }}
    />
  );
}
