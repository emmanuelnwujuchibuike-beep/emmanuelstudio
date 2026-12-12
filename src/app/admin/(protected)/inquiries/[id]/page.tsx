import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { bookingSettings, getInquiry, listSlots } from "@/features/inquiries/admin-queries";
import { BookingControls, FileLink, InquiryControls } from "@/features/inquiries/components/admin/inquiry-controls";
import { fieldsOf, kindLabels, type InquiryKind } from "@/features/inquiries/fields";
import { bookingStateText, nextStates, statusText, type BookingState } from "@/features/inquiries/status";
import { formatMoney } from "@/features/products/pricing";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = { title: "Inquiry" };

export default function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Detail params={params} />
    </Suspense>
  );
}

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const detail = await getInquiry(id);
  if (!detail) notFound();
  const { inquiry: i, events, files, booking, payments, options } = detail;
  const kind = i.kind as InquiryKind;
  const details = (i.details ?? {}) as Record<string, unknown>;
  const labels = new Map(fieldsOf(kind).map((f) => [f.name, f.label]));
  const answers = Object.entries(details).filter(([k]) => k !== "offering_answers");
  const offeringAnswers = Object.entries((details.offering_answers ?? {}) as Record<string, string>);
  const snapshot = (i.price_snapshot ?? null) as Record<string, unknown> | null;
  const [slots, settings] = booking ? await Promise.all([listSlots(), bookingSettings()]) : [[], null];

  return (
    <div className="flex flex-col gap-10" data-admin-inquiry={i.reference}>
      <div className="flex flex-col gap-2">
        <Link href="/admin/inquiries" className="type-body-sm text-ink-secondary hover:text-champagne">
          ← All inquiries
        </Link>
        <p className="type-label text-champagne">{kindLabels[kind]}</p>
        <h1 className="type-h2">{i.reference}</h1>
        <p className="type-body text-ink-secondary">
          {i.name} · <a href={`mailto:${i.email}?subject=${encodeURIComponent(i.reference)}`} className="underline underline-offset-4">{i.email}</a>
          {i.phone ? ` · ${i.phone}` : ""}
          {i.organisation ? ` · ${i.organisation}` : ""} · sent {when(i.created_at)}
        </p>
      </div>

      <div className="grid gap-10 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="flex flex-col gap-10">
          <section className="flex flex-col gap-4" aria-labelledby="answers-title">
            <h2 id="answers-title" className="type-h3">
              What they sent
            </h2>
            {i.products || i.hire_packages || snapshot ? (
              <div className="rounded-lg border border-line bg-surface p-card text-sm" data-admin-snapshot>
                {i.products ? <p>Offering: <Link href={`/products/${i.products.slug}`} className="underline underline-offset-4">{i.products.name}</Link></p> : null}
                {i.hire_packages ? <p>Package: {i.hire_packages.title}</p> : null}
                {i.engagement_type ? <p>Arrangement: {i.engagement_type}</p> : null}
                {options.length ? <p>Chosen extras: {options.join(", ")}</p> : null}
                {snapshot ? (
                  <p className="text-ink-secondary">
                    Shown at the time: {String(snapshot.price_label ?? snapshot.budget ?? "—")}
                    {typeof snapshot.total === "number" && snapshot.currency ? ` · total with extras ${formatMoney(snapshot.total, String(snapshot.currency))}` : ""}
                    {snapshot.quoted ? " · to be quoted" : ""}
                  </p>
                ) : null}
              </div>
            ) : null}
            <dl className="grid gap-4">
              {answers.map(([k, v]) => (
                <div key={k} className="grid gap-1 border-t border-line pt-3">
                  <dt className="type-meta text-ink-muted">{labels.get(k) ?? k}</dt>
                  <dd className="type-body-sm whitespace-pre-line">{Array.isArray(v) ? v.join(", ") : String(v)}</dd>
                </div>
              ))}
              {offeringAnswers.map(([k, v]) => (
                <div key={k} className="grid gap-1 border-t border-line pt-3">
                  <dt className="type-meta text-ink-muted">{k.replace(/_/g, " ")}</dt>
                  <dd className="type-body-sm whitespace-pre-line">{v}</dd>
                </div>
              ))}
              {i.currency ? (
                <div className="grid gap-1 border-t border-line pt-3">
                  <dt className="type-meta text-ink-muted">Budget guidance</dt>
                  <dd className="type-body-sm">
                    {[i.budget_min, i.budget_max].filter((v) => v !== null).map((v) => formatMoney(Number(v), i.currency!)).join(" – ")} ({i.currency})
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="flex flex-col gap-3" aria-labelledby="files-title">
            <h2 id="files-title" className="type-h3">
              Files
            </h2>
            {files.length ? (
              <ul className="flex flex-col gap-2 text-sm" data-admin-files>
                {files.map((f) => (
                  <li key={f.id} className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-surface px-2 py-0.5 text-xs text-ink-muted">{{ customer: "From them", preview: "Preview", final: "Final" }[f.purpose]}</span>
                    <FileLink id={f.id} name={f.name} />
                    <span className="text-ink-muted">{(f.size_bytes / 1048576).toFixed(1)} MB</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="type-body-sm text-ink-secondary">No files.</p>
            )}
          </section>

          <section className="flex flex-col gap-3" aria-labelledby="history-title">
            <h2 id="history-title" className="type-h3">
              History
            </h2>
            <ol className="flex flex-col gap-3" data-admin-history>
              {events.map((e) => (
                <li key={e.id} className="grid gap-1 border-t border-line pt-3 text-sm sm:grid-cols-[11rem_1fr] sm:gap-4">
                  <span className="text-ink-muted">
                    {when(e.created_at)}
                    <span className="block text-xs">{e.visibility === "customer" ? "Customer sees this" : "Private"}</span>
                  </span>
                  <span className="whitespace-pre-line">
                    {e.kind === "status"
                      ? `${e.from_status ? `${label(e.from_status)} → ` : ""}${label(e.to_status ?? "")}`
                      : e.body}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="flex flex-col gap-10">
          <InquiryControls id={i.id} status={i.status} statusLabels={Object.fromEntries(Object.entries(statusText).map(([k, v]) => [k, v.label]))} />
          {booking && settings ? (
            <BookingControls
              id={i.id}
              state={booking.state}
              stateLabel={bookingStateText[booking.state as BookingState].label}
              next={nextStates[booking.state as BookingState].map((s) => ({ id: s, label: bookingStateText[s].label }))}
              slot={booking.production_slots ? `${booking.production_slots.starts_on} · ${booking.production_slots.days} days` : null}
              heldUntil={booking.state === "reserved" ? booking.reserved_until : null}
              slots={slots.filter((s) => !s.blocked).map((s) => ({ id: s.id, label: `${s.starts_on} · ${s.days} days · ${s.used}/${s.capacity} taken` }))}
              terms={{ agreedTotal: booking.agreed_total, currency: booking.currency, revisionRounds: booking.revision_rounds, paymentTerms: booking.payment_terms }}
              deposit={{ percent: booking.deposit_percent, amount: booking.deposit_amount, settingPercent: settings.depositPercent }}
              payments={payments.map((p) => ({ id: p.id, kind: p.kind, amount: Number(p.amount), currency: p.currency, status: p.status, reference: p.reference, at: p.recorded_at }))}
            />
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function label(state: string) {
  return bookingStateText[state as BookingState]?.label ?? statusText[state as keyof typeof statusText]?.label ?? state;
}
