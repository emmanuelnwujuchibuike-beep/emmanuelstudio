import { createHmac } from "node:crypto";
import { z } from "zod";
import { getLinkHub } from "@/features/link-hub/queries";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/*
 * Link Hub analytics intake. The page sends a beacon on load and on each tap;
 * the answer is always 204 and never slows a link down.
 *
 * Privacy: no IP address, user agent or cookie is stored. The visitor is an
 * HMAC of (day, address, browser) under the server secret, cut to 128 bits:
 * enough to count unique visits within one day and to slow spam, and it
 * cannot be linked across days or turned back into an address.
 *
 * Noise: known bots and previewers are ignored; a repeat view from the same
 * visitor within 30 minutes, or a repeat tap on the same link within 30
 * seconds, is not counted again; more than 120 events an hour from one
 * visitor are dropped. Only ids of links on the published hub are accepted.
 */

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|embedly|preview|headless|lighthouse|pagespeed|python|curl|wget|httpclient|axios|node-fetch|go-http|java\//i;
const extraIds = /^(selected-work|social-[a-z]+|announcement|footer-website|contact-email|contact-phone|page)$/;

const body = z.object({
  kind: z.enum(["view", "click", "handoff"]),
  linkId: z.string().regex(/^[a-z0-9-]{2,48}$/).optional(),
  ref: z.enum(["instagram", "tiktok", "facebook", "x", "youtube", "linkedin", "whatsapp", "telegram", "snapchat", "pinterest", "search", "site", "other", "direct"]),
  device: z.enum(["mobile", "tablet", "desktop"]),
});

const done = () => new Response(null, { status: 204, headers: { "cache-control": "no-store" } });

function allowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // Some browsers omit it on beacons; the other checks still apply.
  try {
    const host = new URL(origin).hostname;
    const self = new URL(request.url).hostname;
    return host === self || host === "localhost" || host.endsWith(".localhost") || host === "emmanuelstudio.dev" || host.endsWith(".emmanuelstudio.dev");
  } catch {
    return false;
  }
}

let lastError: string | undefined;

export async function POST(request: Request) {
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua) || !allowedOrigin(request)) return done();
  const text = await request.text();
  if (text.length > 1024) return done();
  let parsed: z.infer<typeof body>;
  try {
    const result = body.safeParse(JSON.parse(text));
    if (!result.success) return done();
    parsed = result.data;
  } catch {
    return done();
  }
  if ((parsed.kind === "view") !== (parsed.linkId === undefined)) return done();

  const secret = process.env.LINK_HUB_SECRET || process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const db = createSupabaseAdminClient();
  if (!secret || !db) return done();

  if (parsed.linkId && !extraIds.test(parsed.linkId)) {
    const hub = await getLinkHub();
    const ids = new Set([hub.featured?.id, ...hub.groups.flatMap((g) => g.links.map((l) => l.id))]);
    if (!ids.has(parsed.linkId)) return done();
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHmac("sha256", secret).update(`link-hub|${day}|${ip}|${ua}`).digest("hex").slice(0, 32);

  const now = Date.now();
  const since = (ms: number) => new Date(now - ms).toISOString();
  const recent = db.from("link_hub_events").select("id", { count: "exact", head: true }).eq("visitor", visitor);
  const [hour, repeat] = await Promise.all([
    recent.gte("at", since(3600_000)),
    parsed.kind === "view"
      ? db.from("link_hub_events").select("id", { count: "exact", head: true }).eq("visitor", visitor).eq("kind", "view").gte("at", since(30 * 60_000))
      : db.from("link_hub_events").select("id", { count: "exact", head: true }).eq("visitor", visitor).eq("kind", parsed.kind).eq("link_id", parsed.linkId!).gte("at", since(30_000)),
  ]);
  if ((hour.count ?? 0) >= 120 || (repeat.count ?? 0) > 0) return done();

  const { error } = await db.from("link_hub_events").insert({ kind: parsed.kind, link_id: parsed.linkId ?? null, visitor, referrer: parsed.ref, device: parsed.device });
  if (error && error.code !== lastError) {
    // Once per kind of failure per server process, not once per visitor.
    lastError = error.code;
    console.error("[link-hub] event not stored:", error.code, error.message);
  }
  return done();
}
