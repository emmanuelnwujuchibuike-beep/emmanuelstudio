import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listInquiries } from "@/features/inquiries/admin-queries";
import { kindLabels, type InquiryKind } from "@/features/inquiries/fields";
import { bookingStateText, inquiryStatuses, statusText, type BookingState } from "@/features/inquiries/status";
import { formatMoney } from "@/features/products/pricing";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Inquiries" };

type Search = Promise<{ kind?: string; status?: string; stage?: string; q?: string }>;

export default function InquiriesPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="type-h2">Inquiries</h1>
        <p className="type-body max-w-prose text-ink-secondary">
          Every request sent from the site: paid projects, hire requests, collaborations, improvements and commercial film bookings. Nothing here has been charged or accepted until you say so.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Inbox searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

const field = "min-h-11 rounded-md border border-line-strong bg-surface px-3 text-sm";

async function Inbox({ searchParams }: { searchParams: Search }) {
  await requireAdmin();
  const filters = await searchParams;
  let rows;
  try {
    rows = await listInquiries(filters);
  } catch (e) {
    return (
      <p role="alert" className="type-body rounded-lg border border-danger/40 bg-danger/10 p-card">
        {(e as Error).message}
      </p>
    );
  }
  const query = new URLSearchParams(Object.entries(filters).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="flex flex-col gap-6">
      {filters.stage && filters.stage in bookingStateText ? (
        <p className="type-body-sm text-ink-secondary">
          Film bookings at “{bookingStateText[filters.stage as BookingState].label}”.{" "}
          <Link href="/admin/inquiries" className="underline underline-offset-4 hover:text-ink">
            Show all inquiries
          </Link>
        </p>
      ) : null}
      <form className="flex flex-wrap items-end gap-3" data-inquiry-filters>
        <label className="flex flex-col gap-1 text-sm">
          Kind
          <select name="kind" defaultValue={filters.kind ?? ""} className={field}>
            <option value="">All</option>
            {(Object.keys(kindLabels) as InquiryKind[]).map((k) => (
              <option key={k} value={k}>
                {kindLabels[k]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Status
          <select name="status" defaultValue={filters.status ?? ""} className={field}>
            <option value="">All</option>
            {inquiryStatuses.map((s) => (
              <option key={s} value={s}>
                {statusText[s].label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Search
          <input name="q" defaultValue={filters.q ?? ""} placeholder="Reference, name, email, organisation" className={`${field} min-w-48`} />
        </label>
        <button className="min-h-11 rounded-md bg-champagne px-4 text-sm font-medium text-canvas">Filter</button>
        <a href={`/admin/inquiries/export${query ? `?${query}` : ""}`} className="min-h-11 content-center rounded-md border border-line-strong px-4 text-sm" data-inquiry-export>
          Export CSV
        </a>
      </form>
      {rows.length ? (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[46rem] text-left text-sm" data-inquiry-table>
            <thead className="border-b border-line text-ink-muted">
              <tr>
                <th className="p-3 font-medium">Reference</th>
                <th className="p-3 font-medium">Kind</th>
                <th className="p-3 font-medium">From</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Budget</th>
                <th className="p-3 font-medium">Sent</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <td className="p-3">
                    <Link href={`/admin/inquiries/${r.id}`} className="font-medium text-ink underline decoration-line-strong underline-offset-4 hover:text-champagne">
                      {r.reference}
                    </Link>
                  </td>
                  <td className="p-3">{kindLabels[r.kind as InquiryKind]}</td>
                  <td className="p-3">
                    {r.name}
                    {r.organisation ? <span className="text-ink-muted"> · {r.organisation}</span> : null}
                  </td>
                  <td className="p-3">
                    {statusText[r.status].label}
                    {r.booking ? <span className="block text-ink-muted">{bookingStateText[r.booking.state as BookingState]?.label}</span> : null}
                  </td>
                  <td className="p-3">
                    {r.currency && (r.budget_min !== null || r.budget_max !== null)
                      ? [r.budget_min, r.budget_max].filter((v) => v !== null).map((v) => formatMoney(Number(v), r.currency!)).join(" – ")
                      : "—"}
                  </td>
                  <td className="p-3 whitespace-nowrap text-ink-secondary">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="type-body text-ink-secondary">No inquiries match.</p>
      )}
    </div>
  );
}
