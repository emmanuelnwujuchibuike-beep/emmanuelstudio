import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { InquiryEventRow, InquiryFileRow, InquiryRow, PaymentRow, ProductionSlotRow, VideoBookingRow } from "@/types/database";
import type { InquiryKind } from "./fields";

/** Admin reads go through RLS as the signed-in admin: nobody else gets rows back. */
async function client() {
  const db = await createSupabaseServerClient();
  if (!db) throw new Error("Supabase is not configured");
  return db;
}

export interface InquiryFilters {
  kind?: string;
  status?: string;
  /** A film booking's state (preview_ready, deposit_requested, in_production…). */
  stage?: string;
  q?: string;
}

export type InquiryListItem = Pick<InquiryRow, "id" | "reference" | "kind" | "status" | "name" | "email" | "organisation" | "created_at" | "currency" | "budget_min" | "budget_max"> & {
  booking: Pick<VideoBookingRow, "state"> | null;
};

export async function listInquiries(filters: InquiryFilters, limit = 200): Promise<InquiryListItem[]> {
  const db = await client();
  const stage = filters.stage && /^[a-z_]{3,30}$/.test(filters.stage) ? filters.stage : null;
  let query = db
    .from("inquiries")
    .select(`id, reference, kind, status, name, email, organisation, created_at, currency, budget_min, budget_max, video_bookings${stage ? "!inner" : ""}(state)`)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filters.kind) query = query.eq("kind", filters.kind as InquiryKind);
  if (filters.status) query = query.eq("status", filters.status as InquiryRow["status"]);
  if (stage) query = query.eq("video_bookings.state", stage);
  const q = filters.q?.trim().replace(/[%,()*]/g, " ").slice(0, 80);
  if (q) query = query.or(`reference.ilike.%${q}%,name.ilike.%${q}%,email.ilike.%${q}%,organisation.ilike.%${q}%`);
  const { data, error } = await query;
  if (error) throw new Error("The inquiries could not be read.");
  return data.map(({ video_bookings, ...row }) => ({ ...row, booking: (Array.isArray(video_bookings) ? video_bookings[0] : video_bookings) ?? null }));
}

export interface InquiryDetail {
  inquiry: InquiryRow & { products: { name: string; slug: string } | null; hire_packages: { title: string } | null };
  events: InquiryEventRow[];
  files: InquiryFileRow[];
  booking: (VideoBookingRow & { production_slots: Pick<ProductionSlotRow, "starts_on" | "days"> | null }) | null;
  payments: PaymentRow[];
  options: string[];
}

export async function getInquiry(id: string): Promise<InquiryDetail | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const db = await client();
  const [{ data: inquiry }, { data: events }, { data: files }, { data: booking }, { data: payments }] = await Promise.all([
    db.from("inquiries").select("*, products(name, slug), hire_packages(title)").eq("id", id).maybeSingle(),
    db.from("inquiry_events").select("*").eq("inquiry_id", id).order("created_at"),
    db.from("inquiry_files").select("*").eq("inquiry_id", id).order("created_at"),
    db.from("video_bookings").select("*, production_slots(starts_on, days)").eq("inquiry_id", id).maybeSingle(),
    db.from("payments").select("*").eq("inquiry_id", id).order("recorded_at"),
  ]);
  if (!inquiry) return null;
  let options: string[] = [];
  if (inquiry.selected_options.length) {
    const { data } = await db.from("package_components").select("id, name").in("id", inquiry.selected_options);
    options = (data ?? []).map((c) => c.name);
  }
  return {
    inquiry: inquiry as InquiryDetail["inquiry"],
    events: events ?? [],
    files: files ?? [],
    booking: (booking as InquiryDetail["booking"]) ?? null,
    payments: payments ?? [],
    options,
  };
}

export async function listSlots(): Promise<(ProductionSlotRow & { used: number })[]> {
  const db = await client();
  const since = new Date(Date.now() - 60 * 86400_000).toISOString().slice(0, 10);
  const [{ data: slots }, { data: bookings }] = await Promise.all([
    db.from("production_slots").select("*").gte("starts_on", since).order("starts_on"),
    db.from("video_bookings").select("slot_id, state, reserved_until").not("slot_id", "is", null),
  ]);
  const now = Date.now();
  const holding = new Set(["confirmed", "preview_in_progress", "preview_ready", "changes_requested", "approved", "deposit_requested", "deposit_verified", "in_production", "in_review", "balance_due"]);
  const used = new Map<string, number>();
  for (const b of bookings ?? []) {
    if (b.slot_id && (holding.has(b.state) || (b.state === "reserved" && b.reserved_until && Date.parse(b.reserved_until) > now))) used.set(b.slot_id, (used.get(b.slot_id) ?? 0) + 1);
  }
  return (slots ?? []).map((s) => ({ ...s, used: used.get(s.id) ?? 0 }));
}

export async function bookingSettings(): Promise<{ reservationHours: number; previewWatermark: boolean; depositPercent: number }> {
  const db = await client();
  const { data } = await db.from("commercial_settings").select("reservation_hours, preview_watermark, default_deposit_percent").eq("id", 1).maybeSingle();
  return { reservationHours: data?.reservation_hours ?? 48, previewWatermark: data?.preview_watermark ?? true, depositPercent: data?.default_deposit_percent ?? 0 };
}
