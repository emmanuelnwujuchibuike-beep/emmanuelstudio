"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { formatMoney } from "@/features/products/pricing";
import { putFile } from "@/lib/supabase/upload";
import type { ActionResult } from "@/lib/actions";
import { addEntry, fileLink, finishAdminUpload, moveBooking, placeInSlot, recordPayment, setInquiryStatus, setTerms, startAdminUpload, verifyPayment } from "../../admin-actions";

const field = "min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm";
const primary = "min-h-11 rounded-md bg-champagne px-4 text-sm font-medium text-canvas disabled:opacity-50";
const secondary = "min-h-11 rounded-md border border-line-strong px-4 text-sm disabled:opacity-50";

/** Runs an admin action, shows its message, and refreshes the page on success. */
function useAct() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<ActionResult<unknown>>, done = "Saved.") =>
    start(async () => {
      const res = await fn();
      setMessage(res.ok ? { ok: true, text: done } : { ok: false, text: res.error });
      if (res.ok) router.refresh();
    });
  const note = message ? (
    <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-ink-secondary" : "text-danger"}`}>
      {message.text}
    </p>
  ) : null;
  return { pending, run, note };
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-card">
      <h2 className="type-h3">{title}</h2>
      {children}
    </section>
  );
}

export function FileLink({ id, name }: { id: string; name: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className="text-left underline decoration-line-strong underline-offset-4 hover:text-champagne"
      onClick={async () => {
        setBusy(true);
        const res = await fileLink(id);
        setBusy(false);
        if (res.ok) window.open(res.data.url, "_blank", "noopener,noreferrer");
      }}
    >
      {name}
    </button>
  );
}

export function InquiryControls({ id, status, statusLabels }: { id: string; status: string; statusLabels: Record<string, string> }) {
  const status$ = useAct();
  const note$ = useAct();
  const [body, setBody] = useState("");
  const [visibility, setVisibility] = useState<"internal" | "customer">("internal");
  return (
    <>
      <Panel title="Status">
        <label className="flex flex-col gap-1 text-sm">
          Where this request stands
          <select className={field} defaultValue={status} disabled={status$.pending} onChange={(e) => status$.run(() => setInquiryStatus(id, e.target.value))} data-admin-status>
            {Object.entries(statusLabels).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <p className="text-xs text-ink-muted">The customer sees the new status on their page. Accepting here records your decision; it charges nothing.</p>
        {status$.note}
      </Panel>
      <Panel title="Notes and updates">
        <textarea className={field} rows={4} maxLength={4000} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Note" data-admin-note />
        <fieldset className="flex flex-col gap-2 text-sm">
          <legend className="sr-only">Who sees it</legend>
          <label className="flex items-center gap-2">
            <input type="radio" checked={visibility === "internal"} onChange={() => setVisibility("internal")} /> Private note (only admins)
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={visibility === "customer"} onChange={() => setVisibility("customer")} data-admin-note-customer /> Update for the customer (shown on their page, and emailed if email is set up)
          </label>
        </fieldset>
        <button
          type="button"
          className={primary}
          disabled={note$.pending || !body.trim()}
          onClick={() => note$.run(async () => {
            const res = await addEntry(id, { body, visibility });
            if (res.ok) setBody("");
            return res;
          }, visibility === "internal" ? "Note saved." : "Update shared.")}
          data-admin-note-save
        >
          {visibility === "internal" ? "Save note" : "Share update"}
        </button>
        {note$.note}
      </Panel>
    </>
  );
}

interface BookingProps {
  id: string;
  state: string;
  stateLabel: string;
  next: { id: string; label: string }[];
  slot: string | null;
  heldUntil: string | null;
  slots: { id: string; label: string }[];
  terms: { agreedTotal: number | null; currency: string | null; revisionRounds: number | null; paymentTerms: string | null };
  deposit: { percent: number | null; amount: number | null; settingPercent: number };
  payments: { id: string; kind: string; amount: number; currency: string; status: string; reference: string | null; at: string }[];
}

export function BookingControls(p: BookingProps) {
  const move$ = useAct();
  const slot$ = useAct();
  const terms$ = useAct();
  const pay$ = useAct();
  const file$ = useAct();
  const [slot, setSlot] = useState("");
  const [terms, setTermsState] = useState({
    agreedTotal: p.terms.agreedTotal?.toString() ?? "",
    currency: p.terms.currency ?? "",
    revisionRounds: p.terms.revisionRounds?.toString() ?? "2",
    paymentTerms: p.terms.paymentTerms ?? "",
  });
  const [payment, setPayment] = useState({ kind: "deposit" as "deposit" | "balance", amount: "", reference: "", note: "", verify: false });
  const [progress, setProgress] = useState<number | null>(null);
  const fixed = !["requested", "reserved", "confirmed", "preview_in_progress", "preview_ready", "changes_requested", "approved"].includes(p.state);
  const verified = p.payments.filter((x) => x.status === "verified" && x.currency === p.terms.currency).reduce((s, x) => s + x.amount, 0);
  const money = (n: number | null) => (n === null || !p.terms.currency ? "—" : formatMoney(n, p.terms.currency));

  async function upload(file: File, purpose: "preview" | "final") {
    file$.run(async () => {
      const ticket = await startAdminUpload(p.id, { name: file.name, size: file.size, type: file.type });
      if (!ticket.ok) return ticket;
      setProgress(0);
      try {
        await putFile(ticket.data.url, file, setProgress);
      } catch {
        setProgress(null);
        return { ok: false, error: "The upload failed." };
      }
      setProgress(null);
      return finishAdminUpload(p.id, ticket.data.path, file.name, purpose);
    }, "File added.");
  }

  return (
    <div className="flex flex-col gap-10" data-admin-booking={p.state}>
      <Panel title="Booking">
        <p className="text-sm">
          Now: <strong data-admin-booking-state>{p.stateLabel}</strong>
          {p.slot ? <span className="block text-ink-secondary">Slot: {p.slot}</span> : <span className="block text-ink-secondary">No slot yet</span>}
          {p.heldUntil ? <span className="block text-ink-muted">Held until {new Date(p.heldUntil).toLocaleString("en-GB")}</span> : null}
        </p>
        {p.next.length ? (
          <div className="flex flex-wrap gap-2">
            {p.next.map((n) => (
              <button key={n.id} type="button" className={secondary} disabled={move$.pending} onClick={() => move$.run(() => moveBooking(p.id, n.id), `Moved to ${n.label.toLowerCase()}.`)} data-admin-move={n.id}>
                {n.label}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-ink-muted">This booking is finished.</p>
        )}
        <p className="text-xs text-ink-muted">The database checks every move: a preview must be uploaded before it is marked ready, a deposit needs an agreed total, and production waits for a verified deposit.</p>
        {move$.note}
      </Panel>

      {["requested", "reserved", "confirmed"].includes(p.state) ? (
        <Panel title="Slot">
          <select className={field} value={slot} onChange={(e) => setSlot(e.target.value)} aria-label="Slot" data-admin-slot>
            <option value="">Choose a slot…</option>
            {p.slots.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={secondary} disabled={!slot || slot$.pending} onClick={() => slot$.run(() => placeInSlot(p.id, slot, false), "Slot held.")}>
              Hold it
            </button>
            <button type="button" className={primary} disabled={!slot || slot$.pending} onClick={() => slot$.run(() => placeInSlot(p.id, slot, true), "Slot confirmed.")} data-admin-slot-confirm>
              Confirm it
            </button>
          </div>
          {slot$.note}
        </Panel>
      ) : null}

      <Panel title="Price and terms">
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <label className="flex flex-col gap-1 text-sm">
            Agreed total
            <input className={field} inputMode="decimal" disabled={fixed} value={terms.agreedTotal} onChange={(e) => setTermsState({ ...terms, agreedTotal: e.target.value })} data-admin-total />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Currency
            <input className={field} maxLength={3} disabled={fixed} value={terms.currency} onChange={(e) => setTermsState({ ...terms, currency: e.target.value.toUpperCase() })} data-admin-currency />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Rounds of changes included
          <input className={field} type="number" min={0} max={20} value={terms.revisionRounds} onChange={(e) => setTermsState({ ...terms, revisionRounds: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Payment terms (the customer sees these)
          <textarea className={field} rows={3} maxLength={1200} value={terms.paymentTerms} onChange={(e) => setTermsState({ ...terms, paymentTerms: e.target.value })} />
        </label>
        <button type="button" className={primary} disabled={terms$.pending} onClick={() => terms$.run(() => setTerms(p.id, terms))} data-admin-terms-save>
          Save terms
        </button>
        <p className="text-xs text-ink-muted">
          {fixed ? "The total is fixed now that a deposit has been requested." : `When you request the deposit, the database takes ${p.deposit.settingPercent}% (from Hire Me settings) of the agreed total.`}
        </p>
        {terms$.note}
      </Panel>

      <Panel title="Payments">
        <dl className="grid grid-cols-2 gap-2 text-sm" data-admin-money>
          <dt className="text-ink-muted">Deposit</dt>
          <dd>{p.deposit.amount !== null ? `${money(p.deposit.amount)} (${p.deposit.percent}%)` : "Not requested"}</dd>
          <dt className="text-ink-muted">Verified so far</dt>
          <dd>{money(verified)}</dd>
          <dt className="text-ink-muted">Remaining</dt>
          <dd data-admin-balance>{p.terms.agreedTotal !== null ? money(Math.max(0, p.terms.agreedTotal - verified)) : "—"}</dd>
        </dl>
        {p.payments.length ? (
          <ul className="flex flex-col gap-2 text-sm" data-admin-payments>
            {p.payments.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-2 border-t border-line pt-2">
                <span>
                  {x.kind} · {formatMoney(x.amount, x.currency)} · <strong>{x.status}</strong>
                  {x.reference ? <span className="text-ink-muted"> · ref {x.reference}</span> : null}
                </span>
                {x.status === "recorded" ? (
                  <span className="flex gap-2">
                    <button type="button" className={secondary} disabled={pay$.pending} onClick={() => pay$.run(() => verifyPayment(p.id, x.id, "verified"), "Verified.")} data-admin-verify>
                      Verify
                    </button>
                    <button type="button" className={secondary} disabled={pay$.pending} onClick={() => pay$.run(() => verifyPayment(p.id, x.id, "rejected"), "Rejected.")}>
                      Reject
                    </button>
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm">
            For
            <select className={field} value={payment.kind} onChange={(e) => setPayment({ ...payment, kind: e.target.value as "deposit" | "balance" })}>
              <option value="deposit">Deposit</option>
              <option value="balance">Balance</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Amount received{p.terms.currency ? ` (${p.terms.currency})` : ""}
            <input className={field} inputMode="decimal" value={payment.amount} onChange={(e) => setPayment({ ...payment, amount: e.target.value })} data-admin-payment-amount />
          </label>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Their payment reference
          <input className={field} maxLength={120} value={payment.reference} onChange={(e) => setPayment({ ...payment, reference: e.target.value })} />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={payment.verify} onChange={(e) => setPayment({ ...payment, verify: e.target.checked })} data-admin-payment-verify /> I’ve confirmed it arrived (verify now)
        </label>
        <button
          type="button"
          className={primary}
          disabled={pay$.pending || !payment.amount}
          onClick={() => pay$.run(() => recordPayment(p.id, payment), payment.verify ? "Recorded and verified." : "Recorded.")}
          data-admin-payment-save
        >
          Record payment
        </button>
        <p className="text-xs text-ink-muted">Payments are confirmed by hand. No card or bank details are taken or stored here.</p>
        {pay$.note}
      </Panel>

      <Panel title="Preview and final files">
        <label className="flex flex-col gap-1 text-sm">
          Upload a preview
          <input type="file" accept="video/mp4,video/quicktime,video/webm,image/png,image/jpeg,image/webp,application/pdf" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "preview")} data-admin-preview-file />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Upload a final file (released to the customer when the booking is delivered)
          <input type="file" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "final")} />
        </label>
        {progress !== null ? <progress max={1} value={progress} className="w-full" aria-label="Upload" /> : null}
        {file$.note}
      </Panel>
    </div>
  );
}
