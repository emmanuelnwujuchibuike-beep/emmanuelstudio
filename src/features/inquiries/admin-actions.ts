"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { notAuthorised, type ActionResult } from "@/lib/actions";
import { getAdminForAction } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notify, trackUrl } from "./notify";
import { safeFileName, extensionOf } from "./server";
import { bookingStateText, inquiryStatuses, nextStates, type BookingState, type InquiryStatus } from "./status";

/**
 * Admin changes. Each one checks the admin on the server, then writes as that
 * admin through RLS. The database's own rules (booking moves, deposit, slot
 * capacity, verified payments) have the final word; their messages are shown
 * as they are because they are written for people.
 */
async function session() {
  const admin = await getAdminForAction();
  const db = admin ? await createSupabaseServerClient() : null;
  return admin && db ? { admin, db } : null;
}

const fromDb = (error: { message: string; code?: string } | null) =>
  error ? (error.code === "P0001" ? error.message.replace(/^slot_unavailable: /, "") : "That change could not be saved.") : null;

const done = (id: string) => {
  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath("/admin/inquiries");
  return { ok: true as const, data: undefined };
};

const id = z.string().uuid();

/** Customer emails carry only customer-facing words and the customer's own link is not re-sent (it is not stored). */
async function tellCustomer(inquiryId: string, db: NonNullable<Awaited<ReturnType<typeof session>>>["db"], subject: string, text: string) {
  const { data } = await db.from("inquiries").select("email, name, reference").eq("id", inquiryId).single();
  if (data) await notify(inquiryId, "customer", { to: data.email, subject: `${data.reference}: ${subject}`, text: `Hello ${data.name},\n\n${text}\n\nOpen your request with the private link from your first email.\n\nEmmanuel Chris` });
}

export async function setInquiryStatus(inquiryId: string, status: string): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  if (!id.safeParse(inquiryId).success || !inquiryStatuses.includes(status as never)) return { ok: false, error: "Unknown status." };
  const { error } = await s.db.from("inquiries").update({ status: status as InquiryStatus, updated_by: s.admin.userId }).eq("id", inquiryId);
  return fromDb(error) ? { ok: false, error: fromDb(error)! } : done(inquiryId);
}

const noteSchema = z.object({ body: z.string().trim().min(1, "Write something first.").max(4000), visibility: z.enum(["internal", "customer"]) });

/** A private note, or an update the customer sees on their page (and by email). */
export async function addEntry(inquiryId: string, input: z.input<typeof noteSchema>): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  const parsed = noteSchema.safeParse(input);
  if (!id.safeParse(inquiryId).success || !parsed.success) return { ok: false, error: parsed.success ? "Unknown request." : parsed.error.issues[0]!.message };
  const { body, visibility } = parsed.data;
  const { error } = await s.db.from("inquiry_events").insert({ inquiry_id: inquiryId, kind: visibility === "internal" ? "note" : "update", visibility, body, actor: s.admin.userId });
  if (error) return { ok: false, error: "That could not be saved." };
  if (visibility === "customer") await tellCustomer(inquiryId, s.db, "an update on your request", body);
  return done(inquiryId);
}

// ---- Video bookings ---------------------------------------------------------------------

export async function moveBooking(inquiryId: string, to: string): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  const { data: current } = await s.db.from("video_bookings").select("state").eq("inquiry_id", inquiryId).maybeSingle();
  if (!current) return { ok: false, error: "No booking for this request." };
  if (!nextStates[current.state as BookingState]?.includes(to as BookingState)) return { ok: false, error: `A booking can’t go from “${bookingStateText[current.state as BookingState].label}” to that.` };
  const { error } = await s.db.from("video_bookings").update({ state: to, updated_by: s.admin.userId }).eq("inquiry_id", inquiryId).eq("state", current.state);
  if (fromDb(error)) return { ok: false, error: fromDb(error)! };
  const words = bookingStateText[to as BookingState];
  const tellOn: BookingState[] = ["confirmed", "preview_ready", "deposit_requested", "deposit_verified", "in_production", "in_review", "balance_due", "completed", "cancelled"];
  if (tellOn.includes(to as BookingState)) await tellCustomer(inquiryId, s.db, words.label.toLowerCase(), `${words.text}${words.action ? `\n\n${words.action}` : ""}`);
  return done(inquiryId);
}

/** Puts the booking in a slot (or a different one). The database refuses a full or closed slot. */
export async function placeInSlot(inquiryId: string, slotId: string, confirm: boolean): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  if (!id.safeParse(slotId).success) return { ok: false, error: "Choose a slot." };
  const { data: current } = await s.db.from("video_bookings").select("state").eq("inquiry_id", inquiryId).maybeSingle();
  if (!current || !["requested", "reserved", "confirmed"].includes(current.state)) return { ok: false, error: "The slot can only change before the preview starts." };
  const state = confirm ? "confirmed" : current.state === "requested" ? "reserved" : current.state;
  const { error } = await s.db.from("video_bookings").update({ slot_id: slotId, state, updated_by: s.admin.userId }).eq("inquiry_id", inquiryId);
  if (fromDb(error)) return { ok: false, error: fromDb(error)! };
  if (state === "confirmed") await tellCustomer(inquiryId, s.db, "your slot is confirmed", bookingStateText.confirmed.text);
  return done(inquiryId);
}

const termsSchema = z.object({
  agreedTotal: z.coerce.number().positive("Enter the agreed total.").max(1e10),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/, "Three-letter currency code, e.g. USD."),
  revisionRounds: z.coerce.number().int().min(0).max(20),
  paymentTerms: z.string().trim().max(1200).optional().default(""),
});

/** The agreed price and terms. Fixed by the database once a deposit is requested. */
export async function setTerms(inquiryId: string, input: z.input<typeof termsSchema>): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  const parsed = termsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const t = parsed.data;
  const { error } = await s.db
    .from("video_bookings")
    .update({ agreed_total: t.agreedTotal, currency: t.currency, revision_rounds: t.revisionRounds, payment_terms: t.paymentTerms || null, updated_by: s.admin.userId })
    .eq("inquiry_id", inquiryId);
  return fromDb(error) ? { ok: false, error: fromDb(error)! } : done(inquiryId);
}

const paymentSchema = z.object({
  kind: z.enum(["deposit", "balance"]),
  amount: z.coerce.number().positive("Enter the amount received.").max(1e10),
  reference: z.string().trim().max(120).optional().default(""),
  note: z.string().trim().max(600).optional().default(""),
  verify: z.boolean().default(false),
});

/** Records money received by hand. Verifying needs this admin, and the currency is the booking's. */
export async function recordPayment(inquiryId: string, input: z.input<typeof paymentSchema>): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const { data: booking } = await s.db.from("video_bookings").select("state, currency").eq("inquiry_id", inquiryId).maybeSingle();
  if (!booking?.currency) return { ok: false, error: "Set the agreed total and currency first." };
  const p = parsed.data;
  if (p.kind === "deposit" && !["deposit_requested", "deposit_verified"].includes(booking.state)) return { ok: false, error: "A deposit is only recorded after it has been requested." };
  if (p.kind === "balance" && !["in_review", "balance_due"].includes(booking.state)) return { ok: false, error: "The balance is recorded once the film is in review or the balance is due." };
  const { error } = await s.db.from("payments").insert({
    inquiry_id: inquiryId,
    kind: p.kind,
    amount: p.amount,
    currency: booking.currency,
    reference: p.reference || null,
    note: p.note || null,
    status: p.verify ? "verified" : "recorded",
    recorded_by: s.admin.userId,
    verified_by: p.verify ? s.admin.userId : null,
  });
  if (fromDb(error)) return { ok: false, error: fromDb(error)! };
  await s.db.from("inquiry_events").insert({ inquiry_id: inquiryId, kind: "payment", visibility: "internal", body: `${p.kind} of ${p.amount} ${booking.currency} recorded${p.verify ? " and verified" : ""}.`, actor: s.admin.userId });
  return done(inquiryId);
}

export async function verifyPayment(inquiryId: string, paymentId: string, verdict: "verified" | "rejected"): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  if (!id.safeParse(paymentId).success) return { ok: false, error: "Unknown payment." };
  const { error } = await s.db.from("payments").update({ status: verdict, verified_by: verdict === "verified" ? s.admin.userId : null }).eq("id", paymentId).eq("inquiry_id", inquiryId);
  if (fromDb(error)) return { ok: false, error: fromDb(error)! };
  await s.db.from("inquiry_events").insert({ inquiry_id: inquiryId, kind: "payment", visibility: "internal", body: `Payment ${verdict}.`, actor: s.admin.userId });
  return done(inquiryId);
}

// ---- Admin files: previews and final deliverables, private ---------------------------

const fileTypes: Record<string, string[]> = {
  "video/mp4": ["mp4"],
  "video/quicktime": ["mov"],
  "video/webm": ["webm"],
  "image/png": ["png"],
  "image/jpeg": ["jpg", "jpeg"],
  "image/webp": ["webp"],
  "application/pdf": ["pdf"],
  "application/zip": ["zip"],
};

export async function startAdminUpload(inquiryId: string, file: { name: string; size: number; type: string }): Promise<ActionResult<{ path: string; url: string }>> {
  const s = await session();
  if (!s) return notAuthorised;
  if (!id.safeParse(inquiryId).success) return { ok: false, error: "Unknown request." };
  if (!fileTypes[file.type]?.includes(extensionOf(file.name))) return { ok: false, error: "That file type isn’t accepted." };
  if (!(file.size > 0 && file.size <= 52428800)) return { ok: false, error: "Files can be up to 50 MB." };
  const path = `${inquiryId}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`;
  const { data, error } = await s.db.storage.from("production-files").createSignedUploadUrl(path);
  if (error || !data) return { ok: false, error: "The upload could not be started." };
  return { ok: true, data: { path, url: data.signedUrl } };
}

export async function finishAdminUpload(inquiryId: string, path: string, name: string, purpose: "preview" | "final"): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  if (!path.startsWith(`${inquiryId}/`) || path.includes("..") || !["preview", "final"].includes(purpose)) return { ok: false, error: "That upload doesn’t belong here." };
  const [folder, file] = path.split("/") as [string, string];
  const { data: listed } = await s.db.storage.from("production-files").list(folder, { search: file, limit: 1 });
  const object = listed?.find((o) => o.name === file);
  if (!object) return { ok: false, error: "The file didn’t arrive." };
  const { error } = await s.db.from("inquiry_files").insert({
    inquiry_id: inquiryId,
    purpose,
    bucket: "production-files",
    path,
    name: safeFileName(name),
    size_bytes: Number(object.metadata?.size ?? 1),
    mime: String(object.metadata?.mimetype ?? "application/octet-stream"),
    created_by: s.admin.userId,
  });
  return error ? { ok: false, error: "The file could not be recorded." } : done(inquiryId);
}

/** A short-lived link for the admin to open a private file. */
export async function fileLink(fileId: string): Promise<ActionResult<{ url: string }>> {
  const s = await session();
  if (!s) return notAuthorised;
  const { data: f } = await s.db.from("inquiry_files").select("bucket, path").eq("id", fileId).maybeSingle();
  if (!f) return { ok: false, error: "File not found." };
  const { data } = await s.db.storage.from(f.bucket).createSignedUrl(f.path, 300);
  return data ? { ok: true, data: { url: data.signedUrl } } : { ok: false, error: "The link could not be made." };
}

// ---- Slots and settings -------------------------------------------------------------------

const slotSchema = z.object({
  startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a start date."),
  days: z.coerce.number().int().min(1).max(90),
  capacity: z.coerce.number().int().min(1).max(20),
  blocked: z.boolean().default(false),
  note: z.string().trim().max(300).optional().default(""),
});

export async function saveSlot(slotId: string | null, input: z.input<typeof slotSchema>): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  const parsed = slotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const v = parsed.data;
  const row = { starts_on: v.startsOn, days: v.days, capacity: v.capacity, blocked: v.blocked, note: v.note || null, updated_by: s.admin.userId };
  if (slotId) {
    const { count } = await s.db.from("video_bookings").select("inquiry_id", { count: "exact", head: true }).eq("slot_id", slotId).not("state", "in", "(requested,cancelled,declined,completed)");
    if ((count ?? 0) > v.capacity) return { ok: false, error: `${count} bookings already use this slot: capacity can’t go below that.` };
  }
  const { error } = slotId ? await s.db.from("production_slots").update(row).eq("id", slotId) : await s.db.from("production_slots").insert(row);
  if (error) return { ok: false, error: "The slot could not be saved." };
  revalidatePath("/admin/slots");
  return { ok: true, data: undefined };
}

export async function deleteSlot(slotId: string): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  const { count } = await s.db.from("video_bookings").select("inquiry_id", { count: "exact", head: true }).eq("slot_id", slotId);
  if (count) return { ok: false, error: "Bookings use this slot. Block it instead." };
  const { error } = await s.db.from("production_slots").delete().eq("id", slotId);
  if (error) return { ok: false, error: "The slot could not be removed." };
  revalidatePath("/admin/slots");
  return { ok: true, data: undefined };
}

const bookingSettingsSchema = z.object({ reservationHours: z.coerce.number().int().min(1).max(720), previewWatermark: z.boolean() });

/** Booking settings live on Part 10's commercial settings row. */
export async function saveBookingSettings(input: z.input<typeof bookingSettingsSchema>): Promise<ActionResult> {
  const s = await session();
  if (!s) return notAuthorised;
  const parsed = bookingSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]!.message };
  const { error } = await s.db.from("commercial_settings").update({ reservation_hours: parsed.data.reservationHours, preview_watermark: parsed.data.previewWatermark, updated_by: s.admin.userId }).eq("id", 1);
  if (error) return { ok: false, error: "The settings could not be saved." };
  revalidatePath("/admin/slots");
  return { ok: true, data: undefined };
}

void trackUrl;
