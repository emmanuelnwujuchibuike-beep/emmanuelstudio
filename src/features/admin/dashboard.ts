import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

/*
 * The admin dashboard: real counts and recent changes, read as the signed-in
 * admin (row policies apply). A source that can't be read shows "—" rather
 * than a made-up zero, and the rest of the dashboard still loads.
 */

export interface Metric {
  label: string;
  value: number | null;
  href: string;
  hint?: string;
}

export interface MetricGroup {
  title: string;
  metrics: Metric[];
}

type Db = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

async function count(promise: PromiseLike<{ count: number | null; error: unknown }>): Promise<number | null> {
  try {
    const { count, error } = await promise;
    return error ? null : (count ?? 0);
  } catch {
    return null;
  }
}

export async function getDashboardMetrics(): Promise<MetricGroup[] | null> {
  const db = await createSupabaseServerClient();
  if (!db) return null;
  const head = { count: "exact" as const, head: true };
  const inquiries = () => db.from("inquiries").select("id", head);
  const bookings = () => db.from("video_bookings").select("inquiry_id", head);

  const [
    total,
    fresh,
    projects,
    hire,
    collaboration,
    improvement,
    upcoming,
    previews,
    deposits,
    production,
    completed,
    products,
    services,
    portfolio,
    drafts,
    films,
  ] = await Promise.all([
    count(inquiries().neq("status", "archived")),
    count(inquiries().eq("status", "received")),
    count(inquiries().eq("kind", "project").not("status", "in", "(closed,archived,declined)")),
    count(inquiries().eq("kind", "hire").not("status", "in", "(closed,archived,declined)")),
    count(inquiries().eq("kind", "collaboration").not("status", "in", "(closed,archived,declined)")),
    count(inquiries().eq("kind", "improvement").not("status", "in", "(closed,archived,declined)")),
    count(bookings().in("state", ["requested", "reserved", "confirmed"])),
    count(bookings().eq("state", "preview_ready")),
    count(db.from("payments").select("id", head).eq("status", "recorded")),
    count(bookings().eq("state", "in_production")),
    count(bookings().eq("state", "completed")),
    count(db.from("products").select("id", head).eq("published", true)),
    count(db.from("services").select("id", head).eq("published", true)),
    count(db.from("portfolio_projects").select("id", head).eq("status", "published")),
    count(db.from("portfolio_projects").select("id", head).eq("status", "draft")),
    count(db.from("portfolio_videos").select("id", head).eq("published", true)),
  ]);

  return [
    {
      title: "Requests",
      metrics: [
        { label: "Open inquiries", value: total, href: "/admin/inquiries", hint: "Everything not archived" },
        { label: "New, not yet reviewed", value: fresh, href: "/admin/inquiries?status=received" },
        { label: "Project requests", value: projects, href: "/admin/inquiries?kind=project" },
        { label: "Hire Me requests", value: hire, href: "/admin/inquiries?kind=hire" },
        { label: "Collaboration requests", value: collaboration, href: "/admin/inquiries?kind=collaboration" },
        { label: "Improvement requests", value: improvement, href: "/admin/inquiries?kind=improvement" },
      ],
    },
    {
      title: "Film bookings",
      metrics: [
        { label: "Booked, not started", value: upcoming, href: "/admin/inquiries?kind=video", hint: "Requested, reserved or confirmed" },
        { label: "Previews awaiting approval", value: previews, href: "/admin/inquiries?stage=preview_ready" },
        { label: "Payments to verify", value: deposits, href: "/admin/inquiries?stage=deposit_requested", hint: "Recorded, not yet verified" },
        { label: "In production", value: production, href: "/admin/inquiries?stage=in_production" },
        { label: "Completed", value: completed, href: "/admin/inquiries?stage=completed" },
      ],
    },
    {
      title: "On the site",
      metrics: [
        { label: "Published projects", value: portfolio, href: "/admin/portfolio" },
        { label: "Draft projects", value: drafts, href: "/admin/portfolio?status=draft" },
        { label: "Published films", value: films, href: "/admin/motion-graphics" },
        { label: "Published offerings", value: products, href: "/admin/products" },
        { label: "Published services", value: services, href: "/admin/services" },
      ],
    },
  ];
}

export interface ActivityItem {
  at: string;
  text: string;
  detail: string | null;
  href: string | null;
  source: "content" | "inquiry" | "brand";
}

/** Keyed by the entity names the database trigger records (see log_admin_activity). */
const entityLinks: Record<string, (id: string | null) => string | null> = {
  project: (id) => (id ? `/admin/portfolio/${id}` : "/admin/portfolio"),
  "motion video": () => "/admin/motion-graphics",
  offering: (id) => (id ? `/admin/products/${id}` : "/admin/products"),
  price: (id) => (id ? `/admin/products/${id}` : "/admin/products"),
  "product category": () => "/admin/products/categories",
  "optional extra": () => "/admin/products",
  "package part": () => "/admin/products",
  service: () => "/admin/services",
  "hire package": () => "/admin/hire",
  "engagement type": () => "/admin/hire",
  "commercial settings": () => "/admin/hire",
  "production slot": () => "/admin/slots",
  "site content": (id) => (id === "homepage" ? "/admin/content/homepage" : id === "pages" ? "/admin/content/seo" : "/admin/content/navigation"),
};

const entityNames: Record<string, string> = { "motion video": "Film", "site content": "Site content", price: "Price of" };
const nameOf = (entity: string) => entityNames[entity] ?? entity.charAt(0).toUpperCase() + entity.slice(1);

const actionWords: Record<string, string> = {
  created: "added",
  updated: "edited",
  published: "published",
  unpublished: "unpublished",
  archived: "archived",
  deleted: "deleted",
  price_changed: "changed",
};

function priceText(detail: unknown): string | null {
  const d = detail as { from?: { amount?: number | null; currency?: string | null; model?: string }; to?: { amount?: number | null; currency?: string | null; model?: string } } | null;
  if (!d?.to) return null;
  const show = (p?: { amount?: number | null; currency?: string | null; model?: string }) =>
    p ? (p.amount != null ? `${p.currency ?? ""} ${p.amount}`.trim() : (p.model ?? "—")) : "—";
  return `${show(d.from)} → ${show(d.to)}`;
}

/** Recent changes across admin content, inquiries and brand, newest first. */
export async function getRecentActivity(db: Db | null = null, limit = 20, sources: ActivityItem["source"][] = ["content", "inquiry", "brand"]): Promise<{ items: ActivityItem[]; missing: string[] }> {
  db ??= await createSupabaseServerClient();
  if (!db) return { items: [], missing: ["everything"] };
  const missing: string[] = [];
  const items: ActivityItem[] = [];

  const [content, events, brand] = await Promise.all([
    sources.includes("content") ? db.from("admin_activity").select("*").order("at", { ascending: false }).limit(limit) : null,
    sources.includes("inquiry")
      ? db.from("inquiry_events").select("id, inquiry_id, kind, body, from_status, to_status, created_at, inquiries(reference, name)").order("created_at", { ascending: false }).limit(limit)
      : null,
    sources.includes("brand") ? db.from("brand_settings_audit").select("id, action, published, changed_fields, created_at").order("created_at", { ascending: false }).limit(limit) : null,
  ]);

  if (content?.error) missing.push("content changes");
  // Price rows are labelled with their offering's id: show the offering's name instead.
  const priceIds = [...new Set((content?.data ?? []).filter((r) => r.entity === "price" && r.entity_id).map((r) => r.entity_id!))];
  const offeringNames = new Map<string, string>();
  if (priceIds.length) {
    const { data } = await db.from("products").select("id, name").in("id", priceIds);
    for (const p of data ?? []) offeringNames.set(p.id, p.name);
  }
  for (const row of content?.data ?? []) {
    const label = row.entity === "price" ? (offeringNames.get(row.entity_id ?? "") ?? "an offering") : row.label;
    items.push({
      at: row.at,
      text: `${nameOf(row.entity)}${label ? ` “${label}”` : ""} ${actionWords[row.action] ?? row.action}`,
      detail: row.action === "price_changed" ? priceText(row.detail) : null,
      href: entityLinks[row.entity]?.(row.entity_id) ?? null,
      source: "content",
    });
  }

  if (events?.error) missing.push("inquiry history");
  for (const e of events?.data ?? []) {
    const inquiry = (Array.isArray(e.inquiries) ? e.inquiries[0] : e.inquiries) as { reference: string; name: string } | null;
    const ref = inquiry ? `${inquiry.reference} (${inquiry.name})` : "Inquiry";
    const what =
      e.kind === "status" && e.to_status
        ? `moved to ${e.to_status.replace(/_/g, " ")}`
        : e.kind === "note"
          ? "note added"
          : e.kind === "payment"
            ? "payment recorded"
            : e.kind === "email"
              ? "email sent"
              : (e.body?.slice(0, 80) ?? e.kind);
    items.push({ at: e.created_at, text: `${ref}: ${what}`, detail: null, href: `/admin/inquiries/${e.inquiry_id}`, source: "inquiry" });
  }

  if (brand?.error) missing.push("brand history");
  for (const b of brand?.data ?? []) {
    items.push({
      at: b.created_at,
      text: `Brand identity ${b.published ? "published" : "draft"} ${b.action === "insert" ? "created" : "edited"}`,
      detail: b.changed_fields.length ? b.changed_fields.slice(0, 6).join(", ").replace(/_/g, " ") : null,
      href: "/admin/brand",
      source: "brand",
    });
  }

  items.sort((a, b) => b.at.localeCompare(a.at));
  return { items: items.slice(0, limit), missing };
}
