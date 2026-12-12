import "server-only";

import type { InquiryKind } from "./fields";
import { db, keyMatches } from "./server";
import { bookingStateText, statusText } from "./status";

/** The inquiry a reference and key open, or null. The reference alone opens nothing. */
export async function findByKey(reference: string, key: string): Promise<{ id: string; kind: InquiryKind; email: string; name: string } | null> {
  if (!/^EC-[A-Z0-9]{6}$/.test(reference) || typeof key !== "string") return null;
  const { data } = await db().from("inquiries").select("id, kind, email, name, access_token_hash, access_expires_at").eq("reference", reference).maybeSingle();
  if (!data || !keyMatches(key, data.access_token_hash) || new Date(data.access_expires_at) < new Date()) return null;
  return { id: data.id, kind: data.kind as InquiryKind, email: data.email, name: data.name };
}

export interface CustomerView {
  reference: string;
  kind: InquiryKind;
  submittedOn: string;
  status: { label: string; text: string };
  selection: string | null;
  booking: null | {
    state: string;
    label: string;
    text: string;
    slot: { startsOn: string; days: number } | null;
    heldUntil: string | null;
    preview: { name: string; url: string } | null;
    canRespond: boolean;
    agreedTotal: number | null;
    currency: string | null;
    depositPercent: number | null;
    depositAmount: number | null;
    paidVerified: number;
    balance: number | null;
    revisionRounds: number | null;
    paymentTerms: string | null;
    finals: { name: string; url: string }[];
  };
  action: string | null;
  updates: { at: string; text: string }[];
  files: { name: string }[];
}

/** Everything a customer may see about their own request, and nothing more. */
export async function customerView(reference: string, key: string): Promise<CustomerView | null> {
  const found = await findByKey(reference, key);
  if (!found) return null;
  const client = db();
  const [{ data: inq }, { data: events }, { data: files }, { data: booking }] = await Promise.all([
    client.from("inquiries").select("reference, kind, status, created_at, price_snapshot, products(name), hire_packages(title)").eq("id", found.id).single(),
    client.from("inquiry_events").select("kind, body, to_status, created_at").eq("inquiry_id", found.id).eq("visibility", "customer").order("created_at"),
    client.from("inquiry_files").select("name, path, bucket, purpose").eq("inquiry_id", found.id),
    client.from("video_bookings").select("*, production_slots(starts_on, days)").eq("inquiry_id", found.id).maybeSingle(),
  ]);
  if (!inq) return null;

  const sign = async (bucket: string, path: string) => (await client.storage.from(bucket).createSignedUrl(path, 600)).data?.signedUrl ?? null;
  const kind = inq.kind as InquiryKind;
  const status = statusText[inq.status as keyof typeof statusText] ?? statusText.received;

  let view: CustomerView["booking"] = null;
  let action: string | null = null;
  if (booking) {
    const state = bookingStateText[booking.state as keyof typeof bookingStateText];
    const previewFile = booking.state === "preview_ready" ? files?.filter((f) => f.purpose === "preview").at(-1) : undefined;
    const finals = booking.state === "completed" ? (files ?? []).filter((f) => f.purpose === "final") : [];
    const { data: paid } = await client.from("payments").select("amount").eq("inquiry_id", found.id).eq("status", "verified").eq("currency", booking.currency ?? "");
    const paidVerified = (paid ?? []).reduce((sum, p) => sum + Number(p.amount), 0);
    const slot = booking.production_slots as { starts_on: string; days: number } | null;
    view = {
      state: booking.state,
      label: state.label,
      text: state.text,
      slot: slot ? { startsOn: slot.starts_on, days: slot.days } : null,
      heldUntil: booking.state === "reserved" ? booking.reserved_until : null,
      preview: previewFile ? { name: previewFile.name, url: (await sign(previewFile.bucket, previewFile.path)) ?? "" } : null,
      canRespond: booking.state === "preview_ready",
      agreedTotal: booking.agreed_total === null ? null : Number(booking.agreed_total),
      currency: booking.currency,
      depositPercent: booking.deposit_percent === null ? null : Number(booking.deposit_percent),
      depositAmount: booking.deposit_amount === null ? null : Number(booking.deposit_amount),
      paidVerified,
      balance: booking.agreed_total === null ? null : Math.max(0, Math.round((Number(booking.agreed_total) - paidVerified) * 100) / 100),
      revisionRounds: booking.revision_rounds,
      paymentTerms: booking.payment_terms,
      finals: await Promise.all(finals.map(async (f) => ({ name: f.name, url: (await sign(f.bucket, f.path)) ?? "" }))),
    };
    action = state.action;
  } else if (inq.status === "awaiting_customer") action = "There is a question waiting for you: see the latest update below.";

  const snapshot = (inq.price_snapshot ?? {}) as Record<string, unknown>;
  const product = inq.products as { name: string } | null;
  const pkg = inq.hire_packages as { title: string } | null;
  return {
    reference: inq.reference,
    kind,
    submittedOn: inq.created_at,
    status,
    selection: product?.name ?? pkg?.title ?? (typeof snapshot.offering === "string" ? snapshot.offering : null),
    booking: view,
    action,
    updates: (events ?? []).map((e) => ({
      at: e.created_at,
      text: e.kind === "status" ? `Now: ${(bookingStateText[e.to_status as keyof typeof bookingStateText] ?? statusText[e.to_status as keyof typeof statusText])?.label ?? e.to_status}` : (e.body ?? ""),
    })),
    files: (files ?? []).filter((f) => f.purpose === "customer").map((f) => ({ name: f.name })),
  };
}
