"use server";

import type { ActionResult } from "@/lib/actions";
import type { Json } from "@/types/database";
import { getHireCatalogue } from "@/features/hiring/queries";
import { budgetText } from "@/features/hiring/budget";
import { packageTotal, priceText } from "@/features/products/pricing";
import { getOffering } from "@/features/products/queries";
import { kindLabels, uploadRules, type InquiryKind } from "./fields";
import { z } from "zod";
import { checkAnswers, checkBudget, type Envelope } from "./schema";
import { ACCESS_DAYS, LIMITS, accessKeyFor, db, extensionOf, hashKey, newReference, safeFileName, visitorHash } from "./server";
import { notify, trackUrl } from "./notify";
import { findByKey } from "./customer";

/** Everything beside the answers, checked before anything else is read. */
const envelopeSchema = z.object({
  kind: z.enum(["project", "hire", "collaboration", "improvement", "video"]),
  idempotencyKey: z.string().uuid(),
  website: z.string().max(200).optional().default(""),
  openedAt: z.number().int(),
  answers: z.record(z.string(), z.unknown()),
  offering: z.string().max(80).optional().default(""),
  options: z.array(z.string().uuid()).max(30).optional().default([]),
  offeringAnswers: z.record(z.string(), z.string().max(2000)).optional().default({}),
  hirePackage: z.string().max(80).optional().default(""),
  engagement: z.string().max(40).optional().default(""),
  slot: z.string().uuid().or(z.literal("")).optional().default(""),
  budgetMin: z.string().max(14).optional().default(""),
  budgetMax: z.string().max(14).optional().default(""),
  currency: z.string().max(3).optional().default(""),
});

export interface Submitted {
  reference: string;
  key: string;
  kind: InquiryKind;
  /** Video only: whether the requested slot is now held for this booking. */
  slotHeld: boolean | null;
  emailed: boolean;
}

const failure = (error: string, fieldErrors?: Record<string, string[]>): ActionResult<never> => ({ ok: false, error, fieldErrors });

/** Kinds that may name a catalogue offering, and the offering types each accepts. */
const OFFERING_KINDS: Partial<Record<InquiryKind, (type: string) => boolean>> = {
  project: () => true,
  video: (type) => type === "motion-graphics" || type === "bundle",
};

export async function submitInquiry(input: Envelope): Promise<ActionResult<Submitted>> {
  const parsed = envelopeSchema.safeParse(input);
  if (!parsed.success) return failure("Something in the form was not recognised. Please reload the page and try again.");
  const env = parsed.data;
  const kind = env.kind;

  // Spam: the hidden field must stay empty and a person takes a few seconds.
  if (env.website || Date.now() - env.openedAt < 2500) return failure("That was very quick. Please check your answers and send again.");

  const client = db();

  // Sent twice (a double tap, or a retry after a dropped connection): same answer, nothing new stored.
  const again = await client.from("inquiries").select("id, reference, kind").eq("idempotency_key", env.idempotencyKey).maybeSingle();
  if (again.data) {
    const booking = again.data.kind === "video" ? (await client.from("video_bookings").select("state").eq("inquiry_id", again.data.id).maybeSingle()).data : null;
    return { ok: true, data: { reference: again.data.reference, key: accessKeyFor(env.idempotencyKey), kind: again.data.kind as InquiryKind, slotHeld: booking ? booking.state === "reserved" : null, emailed: false } };
  }

  const { answers, errors } = checkAnswers(kind, env.answers);
  const budget = checkBudget(env.budgetMin, env.budgetMax, env.currency);
  if (!budget.ok) errors.budget = [budget.error];
  if (Object.keys(errors).length || !budget.ok) return failure("A few answers need another look.", errors);

  // ---- References into the catalogue, checked against what is published now ----
  let productId: string | null = null;
  let options: string[] = [];
  let priceSnapshot: Record<string, unknown> | null = null;
  const offeringAnswers: Record<string, string> = {};
  const accepts = OFFERING_KINDS[kind];
  if (accepts && env.offering) {
    const offering = await getOffering(env.offering);
    if (!offering || !accepts(offering.kind === "bundle" ? "bundle" : offering.offeringType)) return failure("That offering is no longer available. Please choose another.", { offering: ["Please choose another offering."] });
    productId = offering.id;
    const optional = new Set(offering.components.filter((c) => c.inclusion === "optional").map((c) => c.id));
    options = env.options.filter((id) => optional.has(id));
    // Never a figure from the browser: the price is worked out here, from the catalogue.
    const total = offering.kind === "bundle" ? packageTotal(offering.pricing, offering.components, new Set(options)) : null;
    const shown = priceText(offering.pricing);
    priceSnapshot = {
      offering: offering.name,
      price: shown.hasAmount ? [shown.main, shown.suffix].filter(Boolean).join(" ") : null,
      price_label: shown.main,
      total: total?.amount ?? null,
      currency: total?.currency ?? offering.pricing?.currency ?? null,
      quoted: total ? total.amount === null : offering.pricing?.amount == null,
      included: offering.components.filter((c) => c.inclusion === "included").map((c) => c.name),
      chosen: offering.components.filter((c) => options.includes(c.id)).map((c) => c.name),
    };
    for (const field of offering.enquiryFields) {
      const v = env.offeringAnswers[field]?.trim();
      if (v) offeringAnswers[field] = v.slice(0, 2000);
    }
  }

  let hirePackageId: string | null = null;
  let engagement: string | null = null;
  if (kind === "hire") {
    const catalogue = await getHireCatalogue();
    if (env.hirePackage) {
      const pkg = catalogue.packages.find((p) => p.slug === env.hirePackage);
      if (!pkg) return failure("That package is no longer offered. Please choose another, or a custom engagement.", { hirePackage: ["Please choose again."] });
      hirePackageId = pkg.id;
      engagement = pkg.engagement.id;
      const b = budgetText(pkg.budget);
      priceSnapshot = { package: pkg.title, budget: b.main, detail: b.detail, quoted: !b.hasFigure };
    }
    if (env.engagement) {
      if (!catalogue.types.some((t) => t.id === env.engagement)) return failure("That arrangement is not offered at the moment.", { engagement: ["Please choose again."] });
      engagement = env.engagement;
    }
    if (!engagement) return failure("Please choose how you’d like to arrange the work.", { engagement: ["Please choose an arrangement."] });
  }

  // ---- Rate limits ----
  const ipHash = await visitorHash();
  const hourAgo = new Date(Date.now() - 3600_000).toISOString();
  const email = String(answers.email).toLowerCase();
  const [byVisitor, byEmail] = await Promise.all([
    ipHash ? client.from("inquiries").select("id", { count: "exact", head: true }).eq("source_ip_hash", ipHash).gte("created_at", hourAgo) : Promise.resolve({ count: 0 }),
    client.from("inquiries").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", hourAgo),
  ]);
  if ((byVisitor.count ?? 0) >= LIMITS.perVisitorPerHour || (byEmail.count ?? 0) >= LIMITS.perEmailPerHour)
    return failure("A lot of requests have come from here in the last hour. Please try again a little later, or email me directly.");

  // ---- Store ----
  const key = accessKeyFor(env.idempotencyKey);
  const { name, phone, organisation, email: _email, ...rest } = answers;
  void _email;
  const details = Object.keys(offeringAnswers).length ? { ...rest, offering_answers: offeringAnswers } : rest;
  let stored: { id: string; reference: string } | null = null;
  for (let attempt = 0; attempt < 4 && !stored; attempt++) {
    const { data, error } = await client
      .from("inquiries")
      .insert({
        reference: newReference(),
        kind,
        name: String(name),
        email,
        phone: phone ? String(phone) : null,
        organisation: organisation ? String(organisation) : null,
        product_id: productId,
        selected_options: options,
        hire_package_id: hirePackageId,
        engagement_type: engagement,
        service_slug: kind === "improvement" ? "improve-existing" : null,
        details: details as Json,
        budget_min: budget.value.min,
        budget_max: budget.value.max,
        currency: budget.value.currency,
        price_snapshot: priceSnapshot as Json,
        access_token_hash: hashKey(key),
        access_expires_at: new Date(Date.now() + ACCESS_DAYS * 86400_000).toISOString(),
        idempotency_key: env.idempotencyKey,
        source_ip_hash: ipHash,
      })
      .select("id, reference")
      .single();
    if (data) stored = data;
    else if (error?.code === "23505" && error.message.includes("idempotency")) return submitInquiry(input);
    else if (error?.code !== "23505") return failure("Your request could not be saved just now. Nothing was lost on this page: please try again in a moment.");
  }
  if (!stored) return failure("Your request could not be saved just now. Please try again in a moment.");

  // ---- Video: ask the database to hold the slot; it refuses when full or closed ----
  let slotHeld: boolean | null = null;
  if (kind === "video") {
    if (env.slot) {
      const held = await client.from("video_bookings").insert({ inquiry_id: stored.id, slot_id: env.slot, state: "reserved" });
      slotHeld = !held.error;
      if (held.error) await client.from("video_bookings").insert({ inquiry_id: stored.id, state: "requested" });
    } else {
      await client.from("video_bookings").insert({ inquiry_id: stored.id, state: "requested" });
      slotHeld = false;
    }
  }

  // ---- Tell both sides; a failed email never undoes the stored request ----
  const label = kindLabels[kind];
  const emailed = await notify(stored.id, "customer", {
    to: email,
    subject: `${label} received: ${stored.reference}`,
    text: `Thank you, ${String(name)}.\n\nYour ${label.toLowerCase()} is saved as ${stored.reference}. Sending it doesn’t commit you to anything, and nothing is charged.\n\nFollow it here (keep this link private):\n${trackUrl(stored.reference, key)}\n\nEmmanuel Chris`,
  });
  await notify(stored.id, "admin", { to: "", subject: `New ${label.toLowerCase()}: ${stored.reference}`, text: `${String(name)} <${email}> sent a ${label.toLowerCase()}.\nReference ${stored.reference}.\nOpen it in the admin: /admin/inquiries` });

  return { ok: true, data: { reference: stored.reference, key, kind, slotHeld, emailed } };
}

// ---- Customer uploads: a signed, single-use upload address per file ----------------

export async function startUpload(reference: string, key: string, file: { name: string; size: number; type: string }): Promise<ActionResult<{ path: string; url: string; token: string }>> {
  const found = await findByKey(reference, key);
  if (!found) return failure("This link has expired or is not valid.");
  const allowed = uploadRules.types[file.type];
  if (!allowed || !allowed.includes(extensionOf(file.name))) return failure("Only PNG, JPEG, WebP, PDF, text, MP4 and MOV files can be sent.");
  if (!(file.size > 0 && file.size <= uploadRules.maxBytes)) return failure("Each file can be up to 15 MB.");
  const client = db();
  const { count } = await client.from("inquiry_files").select("id", { count: "exact", head: true }).eq("inquiry_id", found.id).eq("purpose", "customer");
  if ((count ?? 0) >= uploadRules.maxFiles) return failure(`Up to ${uploadRules.maxFiles} files can be sent with one request.`);
  const path = `${found.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`;
  const { data, error } = await client.storage.from("inquiry-uploads").createSignedUploadUrl(path);
  if (error || !data) return failure("The upload could not be started. Please try again.");
  return { ok: true, data: { path, url: data.signedUrl, token: data.token } };
}

/** After the upload: check what actually arrived in storage, then record it. */
export async function finishUpload(reference: string, key: string, path: string, name: string): Promise<ActionResult<{ id: string }>> {
  const found = await findByKey(reference, key);
  if (!found || !path.startsWith(`${found.id}/`) || path.includes("..")) return failure("This upload does not belong to your request.");
  const client = db();
  const folder = path.split("/")[0]!;
  const file = path.split("/")[1]!;
  const { data: listed } = await client.storage.from("inquiry-uploads").list(folder, { search: file, limit: 1 });
  const object = listed?.find((o) => o.name === file);
  const size = Number(object?.metadata?.size ?? 0);
  const mime = String(object?.metadata?.mimetype ?? "");
  const allowed = uploadRules.types[mime];
  if (!object || !allowed || !allowed.includes(extensionOf(file)) || size <= 0 || size > uploadRules.maxBytes) {
    if (object) await client.storage.from("inquiry-uploads").remove([path]);
    return failure("That file was not accepted. Please check its type and size.");
  }
  const { data, error } = await client
    .from("inquiry_files")
    .insert({ inquiry_id: found.id, purpose: "customer", bucket: "inquiry-uploads", path, name: safeFileName(name).slice(0, 200), size_bytes: size, mime })
    .select("id")
    .single();
  if (error || !data) return failure("The file arrived but could not be recorded. Please try again.");
  return { ok: true, data: { id: data.id } };
}

// ---- Production slots a visitor may ask for ------------------------------------------

export interface OpenSlot {
  id: string;
  startsOn: string;
  days: number;
  placesLeft: number;
}

/**
 * Slots from tomorrow on, with places left right now. Only a hint for the
 * form: the database decides at the moment of booking.
 */
export async function listOpenSlots(): Promise<OpenSlot[]> {
  const client = db();
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
  const [{ data: slots }, { data: holds }] = await Promise.all([
    client.from("production_slots").select("id, starts_on, days, capacity").eq("blocked", false).gte("starts_on", tomorrow).order("starts_on").limit(40),
    client.from("video_bookings").select("slot_id, state, reserved_until").not("slot_id", "is", null),
  ]);
  const now = Date.now();
  const holding = new Set(["confirmed", "preview_in_progress", "preview_ready", "changes_requested", "approved", "deposit_requested", "deposit_verified", "in_production", "in_review", "balance_due"]);
  const taken = new Map<string, number>();
  for (const h of holds ?? []) {
    const held = holding.has(h.state) || (h.state === "reserved" && h.reserved_until && new Date(h.reserved_until).getTime() > now);
    if (held && h.slot_id) taken.set(h.slot_id, (taken.get(h.slot_id) ?? 0) + 1);
  }
  return (slots ?? [])
    .map((s) => ({ id: s.id, startsOn: s.starts_on, days: s.days, placesLeft: s.capacity - (taken.get(s.id) ?? 0) }))
    .filter((s) => s.placesLeft > 0);
}
