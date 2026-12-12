"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SERVICES_CACHE_TAG } from "./queries";
import { newServiceSchema, serviceSchema } from "./schema";

/*
 * Service pages. Every action (1) verifies the administrator on the server,
 * (2) validates its input again, and (3) uses the admin's own session, so the
 * table's row policies apply too. Nothing here touches prices or orders.
 */

const unavailable = { ok: false, error: "Supabase is not configured." } as const;

const invalid = (error: z.ZodError) =>
  ({
    ok: false,
    error: "Some fields need attention.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  }) as const;

export async function updateService(id: unknown, values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = z.uuid().safeParse(id);
  const parsed = serviceSchema.safeParse(values);
  if (!parsedId.success) return { ok: false, error: "That service no longer exists." };
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { data, error } = await supabase.from("services").update(parsed.data).eq("id", parsedId.data).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("[services] update failed:", error.code, error.message);
    return { ok: false, error: error ? "The changes could not be saved. Please try again." : "That service no longer exists." };
  }
  updateTag(SERVICES_CACHE_TAG);
  return { ok: true, data: undefined, message: parsed.data.published ? "Saved. The service page is updated." : "Saved. The service is hidden." };
}

/** Adds a hidden service with a placeholder text, to be written before it is shown. */
export async function createService(values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = newServiceSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { error } = await supabase.from("services").insert({
    slug: parsed.data.slug,
    title: parsed.data.slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()),
    verb: "Build",
    situation: "Describe the visitor’s situation.",
    summary: "Write a short introduction.",
    pathways: ["paid"],
    primary_pathway: "paid",
    published: false,
    sort_order: 1000,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "A service already uses that address.", fieldErrors: { slug: ["Choose another address."] } };
    console.error("[services] create failed:", error.code, error.message);
    return { ok: false, error: "The service could not be added. Please try again." };
  }
  updateTag(SERVICES_CACHE_TAG);
  return { ok: true, data: undefined, message: "Added as hidden. Fill it in, then publish it." };
}
