"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { CONTENT_CACHE_TAG } from "./queries";
import { contentSchemas } from "./schema";
import { contentKeys } from "./types";

/*
 * Draft and publish for site content. Saving only ever writes the draft row;
 * the public site changes when, and only when, the admin publishes. Every
 * action checks the admin on the server, validates again, and writes with the
 * admin's own session so the row policies (is_admin, second step) apply too.
 */

const keySchema = z.enum(contentKeys);

export async function saveContentDraft(key: unknown, content: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const k = keySchema.safeParse(key);
  if (!k.success) return { ok: false, error: "Unknown content." };
  const schema: z.ZodType = contentSchemas[k.data];
  const parsed = schema.safeParse(content);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Some fields need attention.", fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[] | undefined> };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const { error } = await supabase.from("site_content").upsert({ key: k.data, published: false, content: parsed.data as Json }, { onConflict: "key,published" });
  if (error) {
    console.error("[content] draft save failed:", error.code, error.message);
    return { ok: false, error: "The draft could not be saved. Please try again." };
  }
  return { ok: true, data: undefined, message: "Draft saved. Nothing on the site has changed yet." };
}

/** Makes the saved draft live, then removes the draft. */
export async function publishContent(key: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const k = keySchema.safeParse(key);
  if (!k.success) return { ok: false, error: "Unknown content." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };

  const { data: draft, error: readError } = await supabase.from("site_content").select("content").eq("key", k.data).eq("published", false).maybeSingle();
  if (readError) return { ok: false, error: "The draft could not be read. Please try again." };
  if (!draft) return { ok: false, error: "There is no saved draft to publish." };
  // Validate again: the schema may have tightened since the draft was saved.
  const schema: z.ZodType = contentSchemas[k.data];
  const parsed = schema.safeParse(draft.content);
  if (!parsed.success) return { ok: false, error: `The draft needs attention before it can go live: ${parsed.error.issues[0]?.message ?? "invalid content"}` };

  const { error } = await supabase.from("site_content").upsert({ key: k.data, published: true, content: parsed.data as Json }, { onConflict: "key,published" });
  if (error) {
    console.error("[content] publish failed:", error.code, error.message);
    return { ok: false, error: "Publishing failed. The live site is unchanged." };
  }
  await supabase.from("site_content").delete().eq("key", k.data).eq("published", false);
  updateTag(CONTENT_CACHE_TAG);
  return { ok: true, data: undefined, message: "Published. The site now shows these changes." };
}

/** Throws the draft away; the editor goes back to what is live. */
export async function discardContentDraft(key: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const k = keySchema.safeParse(key);
  if (!k.success) return { ok: false, error: "Unknown content." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const { error } = await supabase.from("site_content").delete().eq("key", k.data).eq("published", false);
  if (error) return { ok: false, error: "The draft could not be removed. Please try again." };
  return { ok: true, data: undefined, message: "Draft discarded. The editor shows what is live." };
}

/** Removes the live edits too, so the built-in wording returns. */
export async function resetContentToDefaults(key: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const k = keySchema.safeParse(key);
  if (!k.success) return { ok: false, error: "Unknown content." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "Supabase is not configured." };
  const { error } = await supabase.from("site_content").delete().eq("key", k.data);
  if (error) return { ok: false, error: "The content could not be reset. Please try again." };
  updateTag(CONTENT_CACHE_TAG);
  return { ok: true, data: undefined, message: "Back to the built-in wording, live now." };
}
