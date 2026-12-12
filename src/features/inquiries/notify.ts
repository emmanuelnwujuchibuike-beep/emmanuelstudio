import "server-only";

import { db } from "./server";

/**
 * Email through Resend's HTTP API, only when it is configured:
 *   RESEND_API_KEY   the API key
 *   RESEND_FROM      a sender on a domain verified in Resend, e.g. "Emmanuel Chris <hello@emmanuelstudio.dev>"
 *   INQUIRY_NOTIFY_TO  where new inquiries are announced (defaults to RESEND_FROM's address)
 *
 * Without them nothing is sent and the history says so. A failed email never
 * touches the stored inquiry. Customer emails carry only customer-facing text.
 */
export const emailConfigured = () => Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM);

interface Mail {
  to: string;
  subject: string;
  text: string;
}

async function send(mail: Mail): Promise<"sent" | "not-configured" | "failed"> {
  if (!emailConfigured()) return "not-configured";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM, to: [mail.to], subject: mail.subject, text: mail.text }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}

const adminAddress = () => process.env.INQUIRY_NOTIFY_TO || process.env.RESEND_FROM?.match(/<([^>]+)>/)?.[1] || process.env.RESEND_FROM || "";

/** Sends one email and writes the outcome to the inquiry's private history. */
export async function notify(inquiryId: string, audience: "customer" | "admin", mail: Mail): Promise<boolean> {
  const to = audience === "admin" ? adminAddress() : mail.to;
  const outcome = to ? await send({ ...mail, to }) : "not-configured";
  const words = { sent: "sent", "not-configured": "not sent: email is not configured", failed: "not sent: the email service refused it" }[outcome];
  await db()
    .from("inquiry_events")
    .insert({ inquiry_id: inquiryId, kind: "email", visibility: "internal", body: `Email to ${audience} (“${mail.subject}”) ${words}.` })
    .then(() => undefined, () => undefined);
  return outcome === "sent";
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://www.emmanuelstudio.dev").replace(/\/$/, "");
export const trackUrl = (reference: string, key: string) => `${siteUrl()}/track?ref=${reference}#key=${key}`;
