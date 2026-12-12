"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { newProjectSchema, projectSchema } from "./project-schema";
import { PORTFOLIO_CACHE_TAG } from "./queries";

/*
 * Portfolio projects. Each action (1) checks the administrator on the server,
 * (2) validates its input again, (3) writes with the admin's own session, so
 * the table policies (is_admin, second step) apply as well. Publishing,
 * unpublishing and archiving are separate actions: saving never changes
 * whether a project is public.
 */

const unavailable = { ok: false, error: "Supabase is not configured." } as const;
const idSchema = z.uuid();

const invalid = (error: z.ZodError) =>
  ({
    ok: false,
    error: error.issues[0] ? `${error.issues[0].path.join(" › ") || "Form"}: ${error.issues[0].message}` : "Some fields need attention.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  }) as const;

/** Adds a draft project with only the essentials; the rest is written before it is published. */
export async function createProject(values: unknown): Promise<ActionResult<{ id: string }>> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = newProjectSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;

  const { data: last } = await supabase.from("portfolio_projects").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await supabase
    .from("portfolio_projects")
    .insert({
      slug: parsed.data.slug,
      title: parsed.data.title,
      description: "Write a short description.",
      kind: parsed.data.category === "motion-graphics" ? "Promotional video" : "Website",
      category: parsed.data.category,
      motion_categories: parsed.data.category === "motion-graphics" ? ["custom-motion"] : [],
      classification: "demonstration",
      status: "draft",
      cover: { type: "art", art: "storefront" },
      sort_order: (last?.sort_order ?? 0) + 10,
    })
    .select("id")
    .single();
  if (error || !data) {
    if (error?.code === "23505") return { ok: false, error: "Another project already uses that address." };
    console.error("[portfolio] create failed:", error?.code, error?.message);
    return { ok: false, error: "The project could not be created. Please try again." };
  }
  return { ok: true, data: { id: data.id }, message: "Draft created. It isn’t on the site until you publish it." };
}

/** Saves the editor. A published project's page updates; a draft stays private. */
export async function saveProject(id: unknown, values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  const parsed = projectSchema.safeParse(values);
  if (!parsedId.success) return { ok: false, error: "That project no longer exists." };
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;

  const v = parsed.data;
  const { data, error } = await supabase
    .from("portfolio_projects")
    .update({
      ...v,
      cover: v.cover as unknown as Json,
      videos: v.videos as unknown as Json,
      story: v.story as unknown as Json,
      film: v.film as unknown as Json,
      features: v.features as unknown as Json,
      screens: v.screens as unknown as Json,
      preview: v.preview as unknown as Json,
      seo: v.seo as unknown as Json,
    })
    .eq("id", parsedId.data)
    .select("status")
    .maybeSingle();
  if (error || !data) {
    if (error?.code === "23505") return { ok: false, error: "Another project already uses that address." };
    if (error) console.error("[portfolio] save failed:", error.code, error.message);
    return { ok: false, error: error ? "The changes could not be saved. Please try again." : "That project no longer exists." };
  }
  if (data.status === "published") updateTag(PORTFOLIO_CACHE_TAG);
  return { ok: true, data: undefined, message: data.status === "published" ? "Saved. The public page is updated." : "Saved. Still a draft: nothing on the site has changed." };
}

const statusSchema = z.enum(["draft", "published", "archived"]);

/** Publish, unpublish (back to draft) or archive. */
export async function setProjectStatus(id: unknown, status: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  const parsedStatus = statusSchema.safeParse(status);
  if (!parsedId.success || !parsedStatus.success) return { ok: false, error: "That change isn’t possible." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;

  if (parsedStatus.data === "published") {
    // Publishing re-checks the whole project: a draft may have been saved half-written.
    const { data: row } = await supabase.from("portfolio_projects").select("*").eq("id", parsedId.data).maybeSingle();
    if (!row) return { ok: false, error: "That project no longer exists." };
    const check = projectSchema.safeParse({ ...row, seo: row.seo ?? {} });
    if (!check.success) return invalid(check.error);
    if (row.description === "Write a short description.") return { ok: false, error: "Write the description before publishing." };
  }

  const { error } = await supabase.from("portfolio_projects").update({ status: parsedStatus.data }).eq("id", parsedId.data);
  if (error) {
    console.error("[portfolio] status change failed:", error.code, error.message);
    return { ok: false, error: "The change could not be saved. Please try again." };
  }
  updateTag(PORTFOLIO_CACHE_TAG);
  const messages = { published: "Published. It’s on the Work page now.", draft: "Unpublished. It’s no longer on the site.", archived: "Archived. It’s off the site and out of the main list." };
  return { ok: true, data: undefined, message: messages[parsedStatus.data] };
}

/** Moves a project one place up or down in the kept order. */
export async function moveProject(id: unknown, direction: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  const dir = z.enum(["up", "down"]).safeParse(direction);
  if (!parsedId.success || !dir.success) return { ok: false, error: "That move isn’t possible." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;

  const { data: rows } = await supabase.from("portfolio_projects").select("id, sort_order").neq("status", "archived").order("sort_order");
  if (!rows) return { ok: false, error: "The order could not be read." };
  const i = rows.findIndex((r) => r.id === parsedId.data);
  const j = dir.data === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return { ok: true, data: undefined };
  const a = rows[i]!;
  const b = rows[j]!;
  // Renumber in tens so equal positions can't stall a swap.
  const order = rows.map((r) => r.id);
  [order[i], order[j]] = [b.id, a.id];
  for (const [index, rowId] of order.entries()) {
    const wanted = (index + 1) * 10;
    if (rows.find((r) => r.id === rowId)?.sort_order !== wanted) {
      const { error } = await supabase.from("portfolio_projects").update({ sort_order: wanted }).eq("id", rowId);
      if (error) return { ok: false, error: "The order could not be saved." };
    }
  }
  updateTag(PORTFOLIO_CACHE_TAG);
  return { ok: true, data: undefined };
}

/**
 * Deletes an archived project for good. Refused while a service, offering or
 * another project still links to it; archiving is the usual way out.
 */
export async function deleteProject(id: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That project no longer exists." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;

  const { data: row } = await supabase.from("portfolio_projects").select("slug, status").eq("id", parsedId.data).maybeSingle();
  if (!row) return { ok: false, error: "That project no longer exists." };
  if (row.status !== "archived") return { ok: false, error: "Archive the project first; only archived projects can be deleted." };

  const [services, products, projects] = await Promise.all([
    supabase.from("services").select("title").contains("project_slugs", [row.slug]),
    supabase.from("products").select("name").contains("example_slugs", [row.slug]),
    supabase.from("portfolio_projects").select("title").contains("related_slugs", [row.slug]),
  ]);
  const users = [...(services.data ?? []).map((s) => `service “${s.title}”`), ...(products.data ?? []).map((p) => `offering “${p.name}”`), ...(projects.data ?? []).map((p) => `project “${p.title}”`)];
  if (users.length) return { ok: false, error: `Still linked from ${users.join(", ")}. Remove those links first, or keep it archived.` };

  const { error } = await supabase.from("portfolio_projects").delete().eq("id", parsedId.data);
  if (error) return { ok: false, error: "The project could not be deleted. Please try again." };
  return { ok: true, data: undefined, message: "Deleted." };
}
