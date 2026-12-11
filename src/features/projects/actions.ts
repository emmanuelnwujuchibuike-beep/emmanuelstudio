"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { storageBuckets } from "@/lib/supabase/storage";
import { codeProjects } from "./data";
import { PORTFOLIO_CACHE_TAG } from "./queries";
import { newVideoSchema, validateVideoFile, videoDetailsSchema, videoExtensions } from "./video-schema";

/*
 * Portfolio videos. As with branding, every action (1) verifies the
 * administrator on the server, (2) validates its input again, and (3) uses
 * the admin's own session, so row and storage policies apply too.
 */

const unavailable = { ok: false, error: "Supabase is not configured." } as const;

const invalid = (error: z.ZodError) =>
  ({
    ok: false,
    error: "Some fields need attention.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  }) as const;

interface UploadTicket {
  path: string;
  signedUrl: string;
}

const uploadSchema = z.object({ type: z.string().max(100), size: z.number().int() });

/** One-time upload URLs for a video and its cover. The files go straight to Storage. */
export async function createVideoUpload(
  request: unknown,
): Promise<ActionResult<{ video: UploadTicket; cover: UploadTicket }>> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = uploadSchema.safeParse(request);
  if (!parsed.success) return { ok: false, error: "Invalid upload request." };
  const problem = validateVideoFile(parsed.data);
  if (problem) return { ok: false, error: problem };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const bucket = supabase.storage.from(storageBuckets.portfolioMedia);
  const id = crypto.randomUUID();
  const [video, cover] = await Promise.all([
    bucket.createSignedUploadUrl(`videos/${id}.${videoExtensions[parsed.data.type]}`),
    bucket.createSignedUploadUrl(`covers/${id}.jpg`),
  ]);
  if (video.error || cover.error) {
    const message = (video.error ?? cover.error)!.message;
    console.error("[portfolio] signed upload failed:", message);
    return {
      ok: false,
      error: /not found|does not exist/i.test(message)
        ? "Video storage isn’t set up yet. Apply the database migrations (npm run db:push)."
        : "The upload could not be started. Please try again.",
    };
  }
  return {
    ok: true,
    data: {
      video: { path: video.data.path, signedUrl: video.data.signedUrl },
      cover: { path: cover.data.path, signedUrl: cover.data.signedUrl },
    },
  };
}

/** "Frenzsave promo film!" to "frenzsave-promo-film". */
function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 80)
    .replace(/^-+|-+$/g, "");
}

/** Adds an uploaded video to the portfolio. */
export async function addVideo(values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = newVideoSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;

  const stem = slugify(parsed.data.title) || "film";
  const reserved = new Set(codeProjects.map((p) => p.slug));
  for (let attempt = 1; attempt <= 20; attempt++) {
    const slug = attempt === 1 ? stem : `${stem}-${attempt}`;
    if (reserved.has(slug)) continue;
    const { error } = await supabase.from("portfolio_videos").insert({ ...parsed.data, slug });
    if (!error) {
      updateTag(PORTFOLIO_CACHE_TAG);
      return {
        ok: true,
        data: undefined,
        message: parsed.data.published ? "Published. The video is now on the Work page." : "Saved as a draft.",
      };
    }
    if (error.code === "23505") continue; // another video has this address
    console.error("[portfolio] add failed:", error.code, error.message);
    break;
  }
  // Don't leave files behind that nothing refers to.
  await supabase.storage.from(storageBuckets.portfolioMedia).remove([parsed.data.video_path, parsed.data.poster_path]);
  return { ok: false, error: "The video could not be saved. Please try again." };
}

export async function updateVideo(id: unknown, values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = z.uuid().safeParse(id);
  const parsed = videoDetailsSchema.safeParse(values);
  if (!parsedId.success) return { ok: false, error: "That video no longer exists." };
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { data, error } = await supabase
    .from("portfolio_videos")
    .update(parsed.data)
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[portfolio] update failed:", error.code, error.message);
    return { ok: false, error: error ? "The changes could not be saved. Please try again." : "That video no longer exists." };
  }
  updateTag(PORTFOLIO_CACHE_TAG);
  return { ok: true, data: undefined, message: "Saved." };
}

/** Deletes a video for good, with its files. */
export async function deleteVideo(id: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = z.uuid().safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That video no longer exists." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { data, error } = await supabase
    .from("portfolio_videos")
    .delete()
    .eq("id", parsedId.data)
    .select("video_path, poster_path")
    .maybeSingle();
  if (error || !data) {
    if (error) console.error("[portfolio] delete failed:", error.code, error.message);
    return { ok: false, error: error ? "The video could not be deleted. Please try again." : "That video no longer exists." };
  }
  updateTag(PORTFOLIO_CACHE_TAG);

  const removed = await supabase.storage
    .from(storageBuckets.portfolioMedia)
    .remove([data.video_path, data.poster_path]);
  if (removed.error) console.error("[portfolio] files left behind:", removed.error.message);
  return { ok: true, data: undefined, message: "Deleted." };
}
