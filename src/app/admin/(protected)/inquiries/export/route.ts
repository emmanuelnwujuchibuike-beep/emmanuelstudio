import { getAdminForAction } from "@/lib/auth/admin";
import { listInquiries } from "@/features/inquiries/admin-queries";
import { kindLabels, type InquiryKind } from "@/features/inquiries/fields";

/** The filtered inbox as CSV. Admins only; private notes and keys never leave. */
export async function GET(request: Request) {
  if (!(await getAdminForAction())) return new Response("Not authorised", { status: 403 });
  const p = new URL(request.url).searchParams;
  const rows = await listInquiries({ kind: p.get("kind") ?? undefined, status: p.get("status") ?? undefined, q: p.get("q") ?? undefined }, 5000);
  // Quote everything, and defuse cells a spreadsheet would run as a formula.
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  const head = ["Reference", "Kind", "Status", "Booking", "Name", "Email", "Organisation", "Budget from", "Budget to", "Currency", "Sent"];
  const lines = rows.map((r) =>
    [r.reference, kindLabels[r.kind as InquiryKind], r.status, r.booking?.state ?? "", r.name, r.email, r.organisation, r.budget_min, r.budget_max, r.currency, r.created_at].map(cell).join(","),
  );
  return new Response([head.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="inquiries-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
