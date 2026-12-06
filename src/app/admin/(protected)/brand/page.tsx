import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getCanonicalBase, getBrand, getBrandEditorState } from "@/features/branding/server";
import { BrandEditor } from "@/features/branding/components/editor/brand-editor";
import { columnsToFormValues } from "@/features/branding/mappers";
import { buildRegionalOptions } from "@/features/branding/regional";
import { requireAdmin } from "@/lib/auth/admin";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { storageBuckets } from "@/lib/supabase/storage";

export const metadata: Metadata = { title: "Brand identity" };

export default function BrandIdentityPage() {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <BrandEditorLoader />
    </Suspense>
  );
}

async function BrandEditorLoader() {
  await requireAdmin();
  const [state, brand] = await Promise.all([getBrandEditorState(), getBrand()]);

  if (state.error) {
    return (
      <div role="alert" className="flex max-w-prose flex-col gap-3 rounded-lg border border-danger/40 bg-danger/10 p-card">
        <h1 className="type-h3">Brand settings unavailable</h1>
        <p className="type-body-sm text-ink-secondary">{state.error}</p>
      </div>
    );
  }

  const working = state.draft ?? state.published;
  return (
    <BrandEditor
      initialValues={columnsToFormValues(working)}
      publishedValues={state.published ? columnsToFormValues(state.published) : null}
      publishedAt={state.published?.updated_at ?? null}
      draftSavedAt={state.draft?.updated_at ?? null}
      regionalOptions={buildRegionalOptions()}
      storage={await checkStorage()}
      siteHost={getCanonicalBase(brand).host}
    />
  );
}

/** Confirms the brand bucket exists so uploads fail early with a clear message. */
async function checkStorage(): Promise<{ ready: boolean; message: string | null }> {
  const admin = createSupabaseAdminClient();
  if (!admin) return { ready: true, message: null }; // cannot verify without the secret key; uploads report errors
  const { error } = await admin.storage.getBucket(storageBuckets.brandAssets);
  return error
    ? {
        ready: false,
        message: "Brand storage is not set up: the “brand-assets” bucket was not found. Apply the database migrations (npm run db:push), then reload.",
      }
    : { ready: true, message: null };
}

function EditorSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-6 xl:grid-cols-[1fr_25rem]">
        <Skeleton className="h-[32rem]" />
        <Skeleton className="hidden h-96 xl:block" />
      </div>
    </div>
  );
}
