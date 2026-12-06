"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getAdminForAction } from "@/lib/auth/admin";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { storageBuckets } from "@/lib/supabase/storage";
import { brandAssetKinds, brandAssetRules, extensionForMime, validateAssetFile } from "./assets";
import { formValuesToColumns } from "./mappers";
import { BRAND_CACHE_TAG } from "./queries";
import { brandSettingsFormSchema } from "./schema";

/*
 * Every action: (1) verifies the administrator server-side, (2) re-validates
 * input with the shared Zod schema, (3) writes with the admin's own session
 * so RLS applies too. Changes are recorded by the database audit trigger.
 */

async function saveDraft(values: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  const parsed = brandSettingsFormSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Some fields need attention.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const { data, error } = await supabase
    .from("brand_settings")
    .upsert({ ...formValuesToColumns(parsed.data), published: false }, { onConflict: "published" })
    .select("updated_at")
    .single();

  if (error) {
    console.error("[brand] save draft failed:", error.code, error.message);
    return { ok: false, error: "The draft could not be saved. Please try again." };
  }
  return { ok: true, data: { updatedAt: data.updated_at } };
}

export async function saveBrandDraft(values: unknown): Promise<ActionResult<{ updatedAt: string }>> {
  if (!(await getAdminForAction())) return notAuthorised;
  const result = await saveDraft(values);
  return result.ok ? { ...result, message: "Draft saved. The live site is unchanged." } : result;
}

export async function publishBrand(values: unknown): Promise<ActionResult<{ publishedAt: string }>> {
  if (!(await getAdminForAction())) return notAuthorised;

  const saved = await saveDraft(values);
  if (!saved.ok) return saved;

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const { data, error } = await supabase.rpc("publish_brand_settings");
  if (error || !data) {
    console.error("[brand] publish failed:", error?.code, error?.message);
    return { ok: false, error: "Publishing failed. Your draft is saved; please try again." };
  }

  // Expire the cached brand everywhere; the next request reads fresh data.
  updateTag(BRAND_CACHE_TAG);
  return { ok: true, data: { publishedAt: data.updated_at }, message: "Published. The site now uses this identity." };
}

const uploadRequestSchema = z.object({
  kind: z.enum(brandAssetKinds as [string, ...string[]]),
  type: z.string().max(100),
  size: z.number().int().nonnegative(),
});

/**
 * Issues a one-time signed upload URL for a brand asset. The browser then
 * uploads directly to Storage (with progress). Authorisation is checked here
 * AND by the storage policy (admins only); type and size are checked here
 * AND by the bucket's limits.
 */
export async function createBrandAssetUpload(
  request: unknown,
): Promise<ActionResult<{ signedUrl: string; publicUrl: string }>> {
  if (!(await getAdminForAction())) return notAuthorised;

  const parsed = uploadRequestSchema.safeParse(request);
  if (!parsed.success) return { ok: false, error: "Invalid upload request." };
  const kind = parsed.data.kind as keyof typeof brandAssetRules;

  const invalid = validateAssetFile(kind, parsed.data);
  if (invalid) return { ok: false, error: invalid };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Storage is not configured." };

  const path = `${kind}/${crypto.randomUUID()}.${extensionForMime[parsed.data.type]}`;
  const bucket = supabase.storage.from(storageBuckets.brandAssets);
  const { data, error } = await bucket.createSignedUploadUrl(path);

  if (error || !data) {
    console.error("[brand] signed upload failed:", error?.message);
    const missingBucket = /bucket not found/i.test(error?.message ?? "");
    return {
      ok: false,
      error: missingBucket
        ? "The brand-assets storage bucket does not exist yet. Apply the database migrations."
        : "Upload could not be started. Please try again.",
    };
  }

  return { ok: true, data: { signedUrl: data.signedUrl, publicUrl: bucket.getPublicUrl(path).data.publicUrl } };
}
