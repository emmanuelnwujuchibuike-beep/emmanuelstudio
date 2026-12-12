"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { HIRE_CACHE_TAG } from "./queries";
import { commercialSettingsSchema, engagementTypeSchema, hirePackageSchema, newHirePackageSchema } from "./schema";

/*
 * Hire Me administration. Every action (1) verifies the administrator on the
 * server, (2) validates its input again, and (3) uses the admin's own session,
 * so the tables' row policies apply too. Nothing here touches catalogue prices,
 * takes a payment or stores payment details.
 */

const unavailable = { ok: false, error: "Supabase is not configured." } as const;

const invalid = (error: z.ZodError) =>
  ({
    ok: false,
    error: "Some fields need attention.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  }) as const;

export async function updateHirePackage(id: unknown, values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = z.uuid().safeParse(id);
  const parsed = hirePackageSchema.safeParse(values);
  if (!parsedId.success) return { ok: false, error: "That package no longer exists." };
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { data, error } = await supabase.from("hire_packages").update(parsed.data).eq("id", parsedId.data).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("[hire] update failed:", error.code, error.message);
    return { ok: false, error: error ? "The changes could not be saved. Please try again." : "That package no longer exists." };
  }
  updateTag(HIRE_CACHE_TAG);
  return { ok: true, data: undefined, message: parsed.data.published ? "Saved. The hire page is updated." : "Saved. The package is hidden." };
}

/** Adds a hidden, unpriced package, to be written before it is published. */
export async function createHirePackage(values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = newHirePackageSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { error } = await supabase.from("hire_packages").insert({
    slug: parsed.data.slug,
    title: parsed.data.slug.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()),
    summary: "Describe who this package is for.",
    work_type: "custom",
    engagement_type: "custom",
    price_mode: "quote",
    published: false,
    sort_order: 1000,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "A package already uses that name.", fieldErrors: { slug: ["Choose another name."] } };
    console.error("[hire] create failed:", error.code, error.message);
    return { ok: false, error: "The package could not be added. Please try again." };
  }
  updateTag(HIRE_CACHE_TAG);
  return { ok: true, data: undefined, message: "Added as hidden. Fill it in, then publish it." };
}

/** Moves a package one place up or down by swapping display order with its neighbour. */
export async function moveHirePackage(id: unknown, direction: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = z.uuid().safeParse(id);
  const dir = z.enum(["up", "down"]).safeParse(direction);
  if (!parsedId.success || !dir.success) return { ok: false, error: "That package no longer exists." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { data: rows, error } = await supabase.from("hire_packages").select("id, sort_order").order("sort_order").order("title");
  if (error) return { ok: false, error: "The order could not be changed. Please try again." };
  const at = rows.findIndex((r) => r.id === parsedId.data);
  const other = rows[dir.data === "up" ? at - 1 : at + 1];
  if (at < 0 || !other) return { ok: true, data: undefined, message: "Already at the end." };

  // Renumber in steps of ten with the pair swapped, so equal numbers can't tie.
  const order = rows.map((r) => r.id);
  const j = order.indexOf(other.id);
  const a = order[at]!;
  order[at] = order[j]!;
  order[j] = a;
  for (const [i, rowId] of order.entries()) {
    const next = (i + 1) * 10;
    if (rows.find((r) => r.id === rowId)?.sort_order === next) continue;
    const { error: e } = await supabase.from("hire_packages").update({ sort_order: next }).eq("id", rowId);
    if (e) return { ok: false, error: "The order could not be changed. Please try again." };
  }
  updateTag(HIRE_CACHE_TAG);
  return { ok: true, data: undefined, message: "Order saved." };
}

export async function updateEngagementType(values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = engagementTypeSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { id, ...rest } = parsed.data;
  const { data, error } = await supabase.from("hire_engagement_types").update(rest).eq("id", id).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("[hire] type update failed:", error.code, error.message);
    return { ok: false, error: "The arrangement could not be saved. Please try again." };
  }
  updateTag(HIRE_CACHE_TAG);
  return { ok: true, data: undefined, message: rest.enabled ? `${rest.label} is offered.` : `${rest.label} is switched off. Its packages are hidden from visitors.` };
}

export async function updateCommercialSettings(values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = commercialSettingsSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createSupabaseServerClient();
  if (!supabase) return unavailable;
  const { data, error } = await supabase.from("commercial_settings").update(parsed.data).eq("id", 1).select("id").maybeSingle();
  if (error || !data) {
    if (error) console.error("[hire] settings update failed:", error.code, error.message);
    return { ok: false, error: "The settings could not be saved. Please try again." };
  }
  return { ok: true, data: undefined, message: "Saved. Payment stages will use these defaults when they open." };
}
