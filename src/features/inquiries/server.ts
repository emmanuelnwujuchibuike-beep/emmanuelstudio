import "server-only";

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Secrets behind anonymous retrieval. The access key is an HMAC of the
 * submission's one-time id under the server secret: 256 bits nobody can
 * guess, and the same key again if a dropped connection makes the visitor
 * send twice. Only its SHA-256 hash is stored.
 */
function secret(): string {
  const key = process.env.INQUIRY_TOKEN_SECRET || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("No server secret configured");
  return key;
}

export const accessKeyFor = (idempotencyKey: string) =>
  createHmac("sha256", secret()).update(`inquiry-access:${idempotencyKey}`).digest("base64url");

export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");

export function keyMatches(key: string, storedHash: string): boolean {
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(key)) return false;
  const a = Buffer.from(hashKey(key), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** EC- and six letters or digits, leaving out ones that are easy to misread. */
export function newReference(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  return `EC-${[...bytes].map((b) => alphabet[b % alphabet.length]).join("")}`;
}

/** The visitor's address, hashed with the secret: enough to slow spam, useless if read. */
export async function visitorHash(): Promise<string | null> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "";
  return ip ? createHmac("sha256", secret()).update(`ip:${ip}`).digest("hex") : null;
}

/** How long a customer's link keeps working. */
export const ACCESS_DAYS = 365;

export const LIMITS = { perVisitorPerHour: 6, perEmailPerHour: 4 };

export function db() {
  const client = createSupabaseAdminClient();
  if (!client) throw new Error("The server key is not configured");
  return client;
}

/** Strips anything but letters, digits, dots, dashes and underscores; keeps the extension. */
export function safeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? "file";
  const cleaned = base.normalize("NFKD").replace(/[^\w.-]+/g, "-").replace(/-+/g, "-").replace(/^[-.]+/, "").slice(-120);
  return cleaned || "file";
}

export const extensionOf = (name: string) => name.toLowerCase().split(".").pop() ?? "";
