import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getContentForAdmin } from "@/features/content/queries";
import { resolveHomepage } from "@/features/home/content/queries";
import { HomeSections } from "@/features/home/home-sections";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Homepage preview", robots: { index: false, follow: false } };

/** The homepage with the saved draft applied. Admins only; visitors never see drafts. */
export default function HomepagePreviewPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[70vh] w-full" />}>
      <Preview />
    </Suspense>
  );
}

async function Preview() {
  await requireAdmin();
  const state = await getContentForAdmin("homepage");
  return (
    <div className="flex flex-col">
      <div role="note" className="mb-6 flex flex-wrap items-center gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4" data-preview-banner>
        <strong className="type-body-sm">{state.hasDraft ? "Preview of the saved draft." : "No draft: this is the live homepage."}</strong>
        <Link href="/admin/content/homepage" className="type-body-sm ml-auto underline underline-offset-4">
          Back to the editor
        </Link>
      </div>
      <HomeSections content={resolveHomepage(state.draft)} />
    </div>
  );
}
