import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getBrand } from "@/features/branding/server";
import { getContentForAdmin, getPublishedContent } from "@/features/content/queries";
import { hubFrom } from "@/features/link-hub/queries";
import type { LinkHubContent } from "@/features/link-hub/types";
import { requireAdmin } from "@/lib/auth/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Link Hub analytics" };

const DAYS = 30;
/** Read the clock outside render (the report is per request, never cached). */
const clock = () => Date.now();
const sourceNames: Record<string, string> = {
  direct: "Direct or app (no referrer)",
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  x: "X",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  snapchat: "Snapchat",
  pinterest: "Pinterest",
  search: "Search engines",
  site: "emmanuelstudio.dev",
  other: "Other sites",
};

export default function LinkHubAnalyticsPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="type-label text-ink-muted">
          <Link href="/admin/link-hub" className="hover:text-ink">
            Link Hub
          </Link>{" "}
          / Analytics
        </p>
        <h1 className="type-h2">Link Hub analytics</h1>
        <p className="type-body-sm max-w-prose text-ink-secondary">
          The last {DAYS} days. A tap is counted when someone taps a link; whether the destination then opened is up to their device and app. Bots, repeat views within 30 minutes and repeat taps within 30 seconds are left out. No addresses or personal details are kept.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-[60vh] w-full" />}>
        <Report />
      </Suspense>
    </div>
  );
}

function Bars({ rows, label }: { rows: { name: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="type-body-sm text-ink-muted">Nothing yet.</p>;
  return (
    <table className="w-full text-sm" aria-label={label}>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name} className="align-middle">
            <th scope="row" className="type-body-sm w-2/5 py-1.5 pr-3 text-left font-normal text-ink-secondary">
              {r.name}
            </th>
            <td className="py-1.5">
              <span className="block h-2.5 rounded-r-[4px] bg-champagne" style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 4 : 0 }} title={`${r.name}: ${r.value}`} />
            </td>
            <td className="type-body-sm w-14 py-1.5 pl-3 text-right tabular-nums text-ink">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

async function Report() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();
  if (!supabase) return <p role="alert">Supabase is not configured.</p>;
  const now = clock();
  const since = new Date(now - DAYS * 86_400_000);
  const [{ data, error }, brand, published, admin] = await Promise.all([
    supabase.from("link_hub_events").select("at, kind, link_id, visitor, referrer, device").gte("at", since.toISOString()).order("at").limit(50_000),
    getBrand(),
    getPublishedContent("link-hub"),
    getContentForAdmin("link-hub"),
  ]);
  if (error) return <p role="alert">Analytics could not be loaded{error.code === "PGRST205" ? ": the analytics table isn’t in the database yet." : "."}</p>;
  const events = data ?? [];
  const hub = hubFrom(published as Partial<LinkHubContent>, brand);
  const draft = hubFrom(admin.draft as Partial<LinkHubContent>, brand);
  const titles = new Map<string, string>([...draft.links, ...hub.links].map((l) => [l.id, l.title]));
  const nameOf = (id: string) =>
    titles.get(id) ?? (id.startsWith("social-") ? `Social: ${id.slice(7)}` : { "selected-work": "Start or view project", page: "Open in browser", announcement: "Announcement", "footer-website": "Footer website", "contact-email": "Contact email", "contact-phone": "Contact phone" }[id] ?? "Removed link");

  const views = events.filter((e) => e.kind === "view");
  const taps = events.filter((e) => e.kind === "click");
  const handoffs = events.filter((e) => e.kind === "handoff");
  const uniques = new Set(views.map((e) => `${e.at.slice(0, 10)}|${e.visitor}`)).size;
  const count = <T extends string>(list: { [k: string]: unknown }[], key: string, name: (k: T) => string = (k) => k) => {
    const m = new Map<string, number>();
    for (const e of list) m.set(String(e[key]), (m.get(String(e[key])) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k, value]) => ({ name: name(k as T), value }));
  };

  const days: { day: string; views: number; taps: number }[] = [];
  for (let i = DAYS - 1; i >= 0; i--) {
    const day = new Date(now - i * 86_400_000).toISOString().slice(0, 10);
    days.push({ day, views: 0, taps: 0 });
  }
  const byDay = new Map(days.map((d) => [d.day, d]));
  for (const e of events) {
    const d = byDay.get(e.at.slice(0, 10));
    if (!d) continue;
    if (e.kind === "view") d.views++;
    else if (e.kind === "click") d.taps++;
  }
  const week = (offset: number) => days.slice(DAYS - 7 * (offset + 1), DAYS - 7 * offset).reduce((s, d) => s + d.views, 0);
  const thisWeek = week(0);
  const lastWeek = week(1);
  const maxDay = Math.max(1, ...days.map((d) => d.views));
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  const tiles = [
    { label: "Page views", value: views.length },
    { label: "Unique visits", value: uniques, note: "Distinct visitors per day, added up" },
    { label: "Link taps", value: taps.length },
    { label: "Tap rate", value: views.length ? `${Math.round((taps.length / views.length) * 100)}%` : "—", note: "Taps per page view" },
    { label: "Views this week", value: thisWeek, note: lastWeek ? `${thisWeek >= lastWeek ? "+" : ""}${Math.round(((thisWeek - lastWeek) / lastWeek) * 100)}% on the week before` : "No views the week before" },
    { label: "Open in browser", value: handoffs.length, note: "Taps on the in-app browser button" },
  ];

  return (
    <div className="flex flex-col gap-10" data-hub-analytics>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-lg border border-line p-4">
            <dt className="type-meta text-ink-muted">{t.label}</dt>
            <dd className="type-h3 mt-1 tabular-nums">{t.value}</dd>
            {t.note ? <dd className="type-meta mt-1 text-ink-muted">{t.note}</dd> : null}
          </div>
        ))}
      </dl>

      <section aria-labelledby="daily" className="flex flex-col gap-3">
        <h2 id="daily" className="type-h3">
          Page views per day
        </h2>
        <div className="flex h-40 items-end gap-[2px] border-b border-line" role="img" aria-label={`Page views per day over the last ${DAYS} days; most in one day: ${maxDay}`}>
          {days.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end" title={`${fmt(d.day)}: ${d.views} views, ${d.taps} taps`}>
              <span className="block w-full rounded-t-[4px] bg-champagne/80 group-hover:bg-champagne" style={{ height: `${(d.views / maxDay) * 100}%`, minHeight: d.views ? 3 : 0 }} />
            </div>
          ))}
        </div>
        <div className="type-meta flex justify-between text-ink-muted">
          <span>{fmt(days[0]!.day)}</span>
          <span>{fmt(days.at(-1)!.day)}</span>
        </div>
        <details>
          <summary className="type-body-sm cursor-pointer text-ink-secondary">Show as a table</summary>
          <table className="type-body-sm mt-2 w-full max-w-md">
            <thead>
              <tr className="text-left text-ink-muted">
                <th className="py-1 font-normal">Day</th>
                <th className="py-1 text-right font-normal">Views</th>
                <th className="py-1 text-right font-normal">Taps</th>
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day}>
                  <td className="py-0.5">{fmt(d.day)}</td>
                  <td className="py-0.5 text-right tabular-nums">{d.views}</td>
                  <td className="py-0.5 text-right tabular-nums">{d.taps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="by-link" className="flex flex-col gap-3">
          <h2 id="by-link" className="type-h3">
            Taps by link
          </h2>
          <Bars label="Taps by link" rows={count(taps, "link_id", nameOf)} />
        </section>
        <section aria-labelledby="by-source" className="flex flex-col gap-3">
          <h2 id="by-source" className="type-h3">
            Where visits came from
          </h2>
          <Bars label="Views by source" rows={count(views, "referrer", (k) => sourceNames[k] ?? k)} />
          <p className="type-meta text-ink-muted">Apps such as Instagram and TikTok are recognised by their in-app browser; others often send no referrer and count as direct.</p>
        </section>
        <section aria-labelledby="by-device" className="flex flex-col gap-3">
          <h2 id="by-device" className="type-h3">
            Devices
          </h2>
          <Bars label="Views by device" rows={count(views, "device", (k) => ({ mobile: "Phone", tablet: "Tablet", desktop: "Computer" })[k as "mobile"] ?? k)} />
        </section>
      </div>
    </div>
  );
}
