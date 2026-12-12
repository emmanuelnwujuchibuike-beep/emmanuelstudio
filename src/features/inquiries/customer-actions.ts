"use server";

import { z } from "zod";
import type { ActionResult } from "@/lib/actions";
import { customerView, findByKey, type CustomerView } from "./customer";
import { notify } from "./notify";
import { db } from "./server";

/** Opens a request with its reference and private key. Wrong or expired keys learn nothing. */
export async function openRequest(reference: string, key: string): Promise<ActionResult<CustomerView>> {
  const view = await customerView(String(reference).trim().toUpperCase(), String(key).trim());
  return view ? { ok: true, data: view } : { ok: false, error: "That reference and key don’t open a request. Check the link in your email." };
}

const responseSchema = z.object({
  decision: z.enum(["approved", "changes_requested", "declined"]),
  feedback: z.string().trim().max(3000).optional().default(""),
});

/**
 * The customer's answer to a preview: the only moves they can make, and only
 * from "preview ready". Payment states are never reachable from here.
 */
export async function respondToPreview(reference: string, key: string, input: z.input<typeof responseSchema>): Promise<ActionResult<CustomerView>> {
  const found = await findByKey(reference, key);
  if (!found || found.kind !== "video") return { ok: false, error: "This link has expired or is not valid." };
  const parsed = responseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Please choose approve, changes or decline." };
  const { decision, feedback } = parsed.data;
  if (decision === "changes_requested" && feedback.length < 3) return { ok: false, error: "Please say what you’d like changed.", fieldErrors: { feedback: ["Please describe the changes."] } };

  const client = db();
  // Only moves on from preview_ready; the database refuses any other jump.
  const { data, error } = await client.from("video_bookings").update({ state: decision }).eq("inquiry_id", found.id).eq("state", "preview_ready").select("state").maybeSingle();
  if (error || !data) return { ok: false, error: "This preview is no longer waiting for an answer. Reload to see where things stand." };
  if (feedback) await client.from("inquiry_events").insert({ inquiry_id: found.id, kind: "update", visibility: "customer", body: `Your notes: ${feedback}` });

  const words = { approved: "approved the preview", changes_requested: "asked for changes to the preview", declined: "declined the preview" }[decision];
  await notify(found.id, "admin", { to: "", subject: `${reference}: the customer ${words}`, text: `${found.name} ${words}.${feedback ? `\n\nTheir notes:\n${feedback}` : ""}` });

  const view = await customerView(reference, key);
  return view ? { ok: true, data: view } : { ok: false, error: "Saved. Reload to see the update." };
}
