"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { PORTFOLIO_CACHE_TAG } from "@/features/projects/queries";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { storageBuckets } from "@/lib/supabase/storage";
import { getMediaUsage } from "./library";
import { mediaRules } from "./rules";

/*
 * Uploads to the public portfolio bucket only. Customer files have their own
 * private buckets and never come through here. Every action checks the admin,
 * validates type and size, and uses the admin's session (storage policies
 * require is_admin, which requires the second sign-in step).
 */

const extension: Record<string, string> = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "video/mp4": "mp4", "video/webm": "webm" };

const fileSchema = z.object({
  name: z.string().trim().min(1).max(200),
  type: z.enum(["image/webp", "image/png", "image/jpeg", "video/mp4", "video/webm"]),
  size: z.number().int().positive(),
});

function checkSize(type: string, size: number): string | null {
  const rule = type.startsWith("image/") ? mediaRules.image : mediaRules.video;
  return size > rule.maxBytes ? `That file is ${(size / 1048576).toFixed(1)} MB; the limit is ${rule.maxBytes / 1048576} MB.` : null;
}

const safeName = (name: string) =>
  name
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "file";

/** A signed address to upload one new file to portfolio-media/library/…. */
export async function startMediaUpload(input: unknown): Promise<ActionResult<{ signedUrl: string; ref: string; path: string }>> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = fileSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Use a WebP, PNG or JPEG picture, or an MP4 or WebM film." };
  const tooBig = checkSize(parsed.data.type, parsed.data.size);
  if (tooBig) return { ok: false, error: tooBig };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Storage is not configured." };
  const folder = parsed.data.type.startsWith("image/") ? "library/images" : "library/films";
  const path = `${folder}/${crypto.randomUUID().slice(0, 8)}-${safeName(parsed.data.name)}.${extension[parsed.data.type]}`;
  const { data, error } = await supabase.storage.from(storageBuckets.portfolioMedia).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[media] signed upload failed:", error?.message);
    return { ok: false, error: "The upload could not be started. Please try again." };
  }
  return { ok: true, data: { signedUrl: data.signedUrl, ref: `storage:${path}`, path } };
}

const pathSchema = z.string().regex(/^[A-Za-z0-9._\-/]{1,300}$/).refine((p) => !p.includes(".."));

/**
 * A signed address to overwrite an existing upload in place. Its address
 * doesn't change, so every page that uses it shows the new file. The new
 * file must be the same kind (picture for picture, film for film).
 */
export async function startMediaReplace(path: unknown, input: unknown): Promise<ActionResult<{ signedUrl: string }>> {
  if (!(await getAdminForAction())) return notAuthorised;
  const p = pathSchema.safeParse(path);
  const parsed = fileSchema.safeParse(input);
  if (!p.success || !parsed.success) return { ok: false, error: "Use a WebP, PNG or JPEG picture, or an MP4 or WebM film." };
  const ext = p.data.split(".").pop();
  if (extension[parsed.data.type] !== ext) return { ok: false, error: `Replace it with a file of the same type (.${ext}), so the address keeps working.` };
  const tooBig = checkSize(parsed.data.type, parsed.data.size);
  if (tooBig) return { ok: false, error: tooBig };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Storage is not configured." };
  const { data, error } = await supabase.storage.from(storageBuckets.portfolioMedia).createSignedUploadUrl(p.data, { upsert: true });
  if (error || !data) return { ok: false, error: "The replacement could not be started. Please try again." };
  return { ok: true, data: { signedUrl: data.signedUrl } };
}

/** After a replacement: refresh the cached portfolio pages. */
export async function finishMediaReplace(): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  updateTag(PORTFOLIO_CACHE_TAG);
  return { ok: true, data: undefined, message: "Replaced. Pages using it now show the new file." };
}

/**
 * Deletes an upload that nothing uses. A file used anywhere (published or
 * not) is refused, with the list of places, rather than breaking a page.
 */
export async function deleteMedia(path: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const p = pathSchema.safeParse(path);
  if (!p.success) return { ok: false, error: "That file no longer exists." };
  const uses = (await getMediaUsage()).get(`storage:${p.data}`) ?? [];
  if (uses.length) {
    return { ok: false, error: `It’s still used by ${uses.map((u) => u.where).join("; ")}. Remove it there first.` };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Storage is not configured." };
  const { error } = await supabase.storage.from(storageBuckets.portfolioMedia).remove([p.data]);
  if (error) return { ok: false, error: "The file could not be deleted. Please try again." };
  return { ok: true, data: undefined, message: "Deleted." };
}
