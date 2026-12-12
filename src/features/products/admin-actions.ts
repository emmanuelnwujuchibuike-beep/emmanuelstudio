"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";
import { categorySchema, newOfferingSchema, offeringSchema } from "./admin-schema";
import { CATALOGUE_CACHE_TAG } from "./queries";

/*
 * Offerings, prices and categories. Every action checks the admin on the
 * server, validates again, and writes with the admin's own session, so the
 * catalogue's row policies (is_admin, second step) apply too. Every price
 * change is written to the activity log by the database (log_admin_activity).
 */

const unavailable = { ok: false, error: "Supabase is not configured." } as const;
const idSchema = z.uuid();

const invalid = (error: z.ZodError) =>
  ({
    ok: false,
    error: error.issues[0] ? `${error.issues[0].path.join(" › ") || "Form"}: ${error.issues[0].message}` : "Some fields need attention.",
  }) as const;

const failed = (what: string, error: { code?: string; message: string } | null) => {
  if (error) console.error(`[products] ${what} failed:`, error.code, error.message);
  return { ok: false, error: error?.code === "23505" ? "Another offering already uses that address." : `The ${what} could not be saved. Nothing after it was changed; please try again.` } as const;
};

export async function createOffering(values: unknown): Promise<ActionResult<{ id: string }>> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = newOfferingSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const db = await createSupabaseServerClient();
  if (!db) return unavailable;
  const { data: last } = await db.from("products").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const bundle = parsed.data.kind === "bundle";
  const { data, error } = await db
    .from("products")
    .insert({
      slug: parsed.data.slug,
      name: parsed.data.name,
      kind: parsed.data.kind,
      offering_type: bundle ? "bundle" : "website",
      summary: "Write a short summary.",
      published: false,
      sort_order: (last?.sort_order ?? 0) + 10,
    })
    .select("id")
    .single();
  if (error || !data) return failed("offering", error);
  await db.from("product_pricing").insert({ product_id: data.id, model: "custom-quote", public: true });
  return { ok: true, data: { id: data.id }, message: "Created, hidden from the site until you publish it." };
}

type Db = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

/** Makes a child table match the list: update kept rows, add new ones, remove the rest. */
async function syncChildren<T extends { id?: string }>(
  db: Db,
  table: "product_variants" | "product_upgrades" | "package_components",
  parentColumn: "product_id" | "package_id",
  parentId: string,
  items: T[],
  toRow: (item: T, index: number) => Record<string, unknown>,
): Promise<{ code?: string; message: string } | null> {
  const { data, error } = await (db.from(table).select("id") as unknown as { eq: (c: string, v: string) => PromiseLike<{ data: { id: string }[] | null; error: { code?: string; message: string } | null }> }).eq(parentColumn, parentId);
  if (error) return error;
  const existing = data ?? [];
  const keep = new Set(items.flatMap((i) => (i.id ? [i.id] : [])));
  const gone = existing.map((r) => r.id).filter((rowId) => !keep.has(rowId));
  if (gone.length) {
    const del = await db.from(table).delete().in("id", gone);
    if (del.error) return del.error;
  }
  for (const [index, item] of items.entries()) {
    const row = { ...toRow(item, index), [parentColumn]: parentId };
    const known = item.id && existing.some((r) => r.id === item.id);
    // Typed per table at the call sites; the shared helper writes plain rows.
    const q = db.from(table) as unknown as {
      update: (r: Record<string, unknown>) => { eq: (c: string, v: string) => PromiseLike<{ error: { code?: string; message: string } | null }> };
      insert: (r: Record<string, unknown>) => PromiseLike<{ error: { code?: string; message: string } | null }>;
    };
    const res = known ? await q.update(row).eq("id", item.id!) : await q.insert(row);
    if (res.error) return res.error;
  }
  return null;
}

export async function saveOffering(id: unknown, values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That offering no longer exists." };
  const parsed = offeringSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const db = await createSupabaseServerClient();
  if (!db) return unavailable;
  const pid = parsedId.data;
  const { kind, pricing, private: internal, variants, upgrades, components, process, faqs, ...fields } = parsed.data;

  const { data: current } = await db.from("products").select("kind, published").eq("id", pid).maybeSingle();
  if (!current) return { ok: false, error: "That offering no longer exists." };
  if (current.kind !== kind) return { ok: false, error: "An offering can’t change between product and bundle." };

  // Parts carrying a promotion (the 7-day FrenzSave placement) keep their schedule: they can't be removed here.
  if (kind === "bundle") {
    const { data: parts } = await db.from("package_components").select("id, name, promotion_configs(id)").eq("package_id", pid);
    const kept = new Set(components.flatMap((c) => (c.id ? [c.id] : [])));
    const promo = (parts ?? []).find((p) => !kept.has(p.id) && (Array.isArray(p.promotion_configs) ? p.promotion_configs.length : p.promotion_configs));
    if (promo) return { ok: false, error: `“${promo.name}” runs a scheduled promotion, so it can’t be removed from the bundle.` };
    const known = new Set((parts ?? []).map((p) => p.id));
    const bad = components.find((c) => c.depends_on && !known.has(c.depends_on));
    if (bad) return { ok: false, error: `“${bad.name}” depends on a part that isn’t saved yet. Save first, then set what it depends on.` };
  }

  const product = await db
    .from("products")
    .update({ ...fields, process: process as Json, faqs: faqs as Json })
    .eq("id", pid);
  if (product.error) return failed("offering", product.error);

  const price = await db.from("product_pricing").upsert({ product_id: pid, ...pricing }, { onConflict: "product_id" });
  if (price.error) return failed("price", price.error);

  const priv = await db.from("product_pricing_private").upsert({ product_id: pid, ...internal }, { onConflict: "product_id" });
  if (priv.error) return failed("private pricing note", priv.error);

  const extraRow = (e: (typeof variants)[number], i: number) => ({ name: e.name, description: e.description, amount: e.amount, currency: e.currency, sort_order: (i + 1) * 10 });
  const v = await syncChildren(db, "product_variants", "product_id", pid, variants, extraRow);
  if (v) return failed("versions", v);
  const u = await syncChildren(db, "product_upgrades", "product_id", pid, upgrades, extraRow);
  if (u) return failed("optional extras", u);
  if (kind === "bundle") {
    const c = await syncChildren(db, "package_components", "package_id", pid, components, ({ specification, ...c }, i) => ({
      ...c,
      specification: specification as Json,
      sort_order: (i + 1) * 10,
    }));
    if (c) return failed("bundle parts", c);
  }

  updateTag(CATALOGUE_CACHE_TAG);
  return { ok: true, data: undefined, message: current.published ? "Saved. The Products page is updated." : "Saved. Still hidden from the site." };
}

export async function setOfferingPublished(id: unknown, published: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  const value = z.boolean().safeParse(published);
  if (!parsedId.success || !value.success) return { ok: false, error: "That change isn’t possible." };
  const db = await createSupabaseServerClient();
  if (!db) return unavailable;
  if (value.data) {
    const { data } = await db.from("products").select("summary").eq("id", parsedId.data).maybeSingle();
    if (data?.summary === "Write a short summary.") return { ok: false, error: "Write the summary before publishing." };
  }
  const { error } = await db.from("products").update({ published: value.data }).eq("id", parsedId.data);
  if (error) return failed("visibility", error);
  updateTag(CATALOGUE_CACHE_TAG);
  return { ok: true, data: undefined, message: value.data ? "Published. It’s on the Products page now." : "Hidden. It’s no longer on the site; enquiries already made keep it." };
}

/** Deletes a hidden offering nobody has enquired about. Hiding is the usual way out. */
export async function deleteOffering(id: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That offering no longer exists." };
  const db = await createSupabaseServerClient();
  if (!db) return unavailable;
  const { data } = await db.from("products").select("published, name").eq("id", parsedId.data).maybeSingle();
  if (!data) return { ok: false, error: "That offering no longer exists." };
  if (data.published) return { ok: false, error: "Hide the offering first; only hidden offerings can be deleted." };
  const [{ count: enquiries }, { count: linked }, { data: services }] = await Promise.all([
    db.from("inquiries").select("id", { count: "exact", head: true }).eq("product_id", parsedId.data),
    db.from("package_components").select("id", { count: "exact", head: true }).eq("linked_product_id", parsedId.data),
    db.from("services").select("title, product_slugs"),
  ]);
  if (enquiries) return { ok: false, error: `${enquiries} inquir${enquiries === 1 ? "y refers" : "ies refer"} to it, so it’s kept for the record. Leave it hidden.` };
  if (linked) return { ok: false, error: "A bundle part is produced by this offering. Change that part first." };
  const { data: slugRow } = await db.from("products").select("slug").eq("id", parsedId.data).maybeSingle();
  const service = (services ?? []).find((s) => s.product_slugs.includes(slugRow?.slug ?? ""));
  if (service) return { ok: false, error: `The service “${service.title}” links to it. Remove that link first.` };
  const { error } = await db.from("products").delete().eq("id", parsedId.data);
  if (error) return failed("deletion", error);
  updateTag(CATALOGUE_CACHE_TAG);
  return { ok: true, data: undefined, message: "Deleted." };
}

export async function moveOffering(id: unknown, direction: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  const dir = z.enum(["up", "down"]).safeParse(direction);
  if (!parsedId.success || !dir.success) return { ok: false, error: "That move isn’t possible." };
  const db = await createSupabaseServerClient();
  if (!db) return unavailable;
  const { data: rows } = await db.from("products").select("id, sort_order").order("sort_order");
  if (!rows) return { ok: false, error: "The order could not be read." };
  const i = rows.findIndex((r) => r.id === parsedId.data);
  const j = dir.data === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= rows.length) return { ok: true, data: undefined };
  const order = rows.map((r) => r.id);
  [order[i], order[j]] = [order[j]!, order[i]!];
  for (const [index, rowId] of order.entries()) {
    const wanted = (index + 1) * 10;
    if (rows.find((r) => r.id === rowId)?.sort_order !== wanted) {
      const { error } = await db.from("products").update({ sort_order: wanted }).eq("id", rowId);
      if (error) return { ok: false, error: "The order could not be saved." };
    }
  }
  updateTag(CATALOGUE_CACHE_TAG);
  return { ok: true, data: undefined };
}

export async function saveCategory(values: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsed = categorySchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const db = await createSupabaseServerClient();
  if (!db) return unavailable;
  const { id, ...row } = parsed.data;
  const { error } = id ? await db.from("product_categories").update(row).eq("id", id) : await db.from("product_categories").insert(row);
  if (error) return { ok: false, error: error.code === "23505" ? "Another category already uses that address." : "The category could not be saved." };
  updateTag(CATALOGUE_CACHE_TAG);
  return { ok: true, data: undefined, message: "Category saved." };
}

/** Removes an empty category; offerings in it would lose their filter. */
export async function deleteCategory(id: unknown): Promise<ActionResult> {
  if (!(await getAdminForAction())) return notAuthorised;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { ok: false, error: "That category no longer exists." };
  const db = await createSupabaseServerClient();
  if (!db) return unavailable;
  const { count } = await db.from("products").select("id", { count: "exact", head: true }).eq("category_id", parsedId.data);
  if (count) return { ok: false, error: `${count} offering${count === 1 ? " is" : "s are"} in this category. Move ${count === 1 ? "it" : "them"} first, or hide the category.` };
  const { error } = await db.from("product_categories").delete().eq("id", parsedId.data);
  if (error) return { ok: false, error: "The category could not be deleted." };
  updateTag(CATALOGUE_CACHE_TAG);
  return { ok: true, data: undefined, message: "Category deleted." };
}
